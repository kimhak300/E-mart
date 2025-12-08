// ===========================================================================>> Core Library
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';

// ============================================================================>> Third Party Library
import { col, literal, Op, OrderItem } from 'sequelize';

// ===========================================================================>> Costom Library
import OrderDetails from '@app/models/order/detail.model';
import Order from '@app/models/order/order.model';
import User from '@app/models/user/user.model';
import { FileService } from 'src/app/services/file.service';
import Product from 'src/app/models/product/product.model';
import ProductType from 'src/app/models/product/type.model';
import { CreateProductDto, UpdateProductDto } from './dto';
import { List } from './interface';
import { Fn, Col, Literal } from 'sequelize/types/utils';
import { of } from 'rxjs';
export type Orders = Fn | Col | Literal | OrderItem[];

@Injectable()
export class ProductService {

    constructor(private readonly fileService: FileService) { };

    // Method to retrieve the setup data for product types
    async getSetupData():Promise<any> {
        // Fetch product types
       try {
            const productTypes = await ProductType.findAll({
                attributes: ['id', 'name'],
            });

            // Fetch users
            const users = await User.findAll({
                attributes: ['id', 'name'],
            });
        return {
            productTypes,
            users,
        };
       } catch (error) {
           console.error('Error in setup method:', error); // Log the error for debugging
           return {
               status: 'error',
               message: 'products/setup',
           };
        
       }
    }

    // -----------------------------------------
    // Get Data (Listing)
    // -----------------------------------------
    async getData(params: {
        page: number;
        limit: number;
        key?: string;
        type?: number;
        creator?: number;
        startDate?: string;
        endDate?: string;
        sort_by?: string;
        order?: string;
    }): Promise<List | any> {

        try {
            // Pagination
            const offset = (params.page - 1) * params.limit;

            // Cambodia Time
            const toCambodiaDate = (dateString: string, isEndOfDay = false): Date => {
                const date = new Date(dateString);
                const utcOffset = 7 * 60;
                const localDate = new Date(date.getTime() + utcOffset * 60 * 1000);

                localDate.setHours(
                    isEndOfDay ? 23 : 0,
                    isEndOfDay ? 59 : 0,
                    isEndOfDay ? 59 : 0,
                    isEndOfDay ? 999 : 0
                );

                return localDate;
            };

            const start = params.startDate ? toCambodiaDate(params.startDate) : null;
            const end   = params.endDate   ? toCambodiaDate(params.endDate, true) : null;

            // WHERE CLAUSE
            const where: any = {};

            if (params.key) {
                where[Op.or] = [
                    { code: { [Op.iLike]: `%${params.key}%` } },
                    { name: { [Op.iLike]: `%${params.key}%` } },
                ];
            }

            if (params.type) {
                where.type_id = Number(params.type);
            }

            if (params.creator) {
                where.creator_id = Number(params.creator);
            }

            if (start && end) {
                where.created_at = { [Op.between]: [start, end] };
            }

            // -------------------------------------
            // SORTING FIXED
            // -------------------------------------
            let orderNormalized = 'DESC';

            if (typeof params.order === 'string' && params.order.trim() !== '') {
                const up = params.order.toUpperCase();
                if (['ASC', 'DESC'].includes(up)) {
                    orderNormalized = up;
                }
            }

            const sortField = params.sort_by || 'id';
            const sort: Orders = [];

            switch (sortField) {
                case 'name':
                    sort.push([col('name'), orderNormalized]);
                    break;
                case 'unit_price':
                    sort.push([col('unit_price'), orderNormalized]);
                    break;
                case 'total_sale':
                    sort.push([literal('"total_sale"'), orderNormalized]);
                    break;
                default:
                    sort.push([sortField, orderNormalized]);
                    break;
            }

            // ======================================
            // QUERY PRODUCTS
            // ======================================
            const { rows, count } = await Product.findAndCountAll({
                attributes: [
                    'id',
                    'code',
                    'name',
                    'image',
                    'unit_price',
                    'created_at',
                    [
                        literal(`(
                            SELECT SUM(qty) 
                            FROM order_details AS od 
                            WHERE od.product_id = "Product"."id"
                        )`),
                        'total_sale',
                    ],
                ],
                include: [
                    {
                        model: ProductType,
                        attributes: ['id', 'name'],
                    },
                    {
                        model: OrderDetails,
                        as: 'pod',
                        attributes: [],
                    },
                    {
                        model: User,
                        attributes: ['id', 'name', 'avatar'],
                    },
                ],
                where,
                distinct: true,
                offset,
                order: sort,
                limit: params.limit,
            });

            return {
                status: 'success',
                data: rows,
                pagination: {
                    page: params.page,
                    limit: params.limit,
                    totalPage: Math.ceil(count / params.limit),
                    total: count,
                },
            };

        } catch (error) {
            console.error('Error in listing method:', error);
            return {
                status: 'error',
                message: 'products/getData',
            };
        }
    }
    

    async view(product_id: number) {
        const where: any = {
            product_id: product_id,
        };

        const data = await Order.findAll({
            attributes: ['id', 'receipt_number', 'total_price', 'platform', 'ordered_at'],
            include: [
                {
                    model: OrderDetails,
                    where: where,
                    attributes: ['id', 'unit_price', 'qty'],
                    include: [
                        {
                            model: Product,
                            attributes: ['id', 'name', 'code', 'image'],
                            include: [{ model: ProductType, attributes: ['name'] }],
                        },
                    ],
                },
                { model: User, attributes: ['id', 'avatar', 'name'] },
            ],
            order: [['ordered_at', 'DESC']],
            limit: 10,
        });
        return { data: data };
    }

    // Method to create a new product
    async create(body: CreateProductDto, creator_id: number): Promise<{ data: Product, message: string }> {
        // Check if the product code already exists
        const checkExistCode = await Product.findOne({
            where: { code: body.code }
        });
        if (checkExistCode) {
            throw new BadRequestException('This code already exists in the system.');
        }

        // Check if the product name already exists
        const checkExistName = await Product.findOne({
            where: { name: body.name }
        });
        if (checkExistName) {
            throw new BadRequestException('This name already exists in the system.');
        }

        const result = await this.fileService.uploadBase64Image('product', body.image);
        if (result.error) {
            throw new BadRequestException(result.error);
        }
        // Replace base64 string by file URI from FileService
        body.image = result.file.uri;

        // Create the new product
        const product = await Product.create({
            ...body,
            creator_id,
        });
        const data = await Product.findByPk(product.id, {
            attributes: ['id', 'code', 'name', 'image', 'unit_price', 'created_at',
                [literal(`(SELECT COUNT(*) FROM order_details AS od WHERE od.product_id = "Product"."id" )`),
                    'total_sale',]],
            include: [
                {
                    model: ProductType,
                    attributes: ['id', 'name']
                },
                {
                    model: OrderDetails,
                    as: 'pod',
                    attributes: [],
                },
                {
                    model: User,
                    attributes: ['id', 'name', 'avatar'],
                }
            ],
        });
        return {
            data: data,
            message: 'Product has been created.'
        };
    }

    // Method to update an existing product
    async update(body: UpdateProductDto, id: number): Promise<{ data: Product, message: string }> {
        // Check if the product with the given ID exists
        const checkExist = await Product.findByPk(id);
        if (!checkExist) {
            throw new BadRequestException('No data found for the provided ID.');
        }

        // Check if the updated code already exists for another product
        const checkExistCode = await Product.findOne({
            where: {
                id: { [Op.not]: id },
                code: body.code
            }
        });
        if (checkExistCode) {
            throw new BadRequestException('This code already exists in the system.');
        }

        // Check if the updated name already exists for another product
        const checkExistName = await Product.findOne({
            where: {
                id: { [Op.not]: id },
                name: body.name
            }
        });
        if (checkExistName) {
            throw new BadRequestException('This name already exists in the system.');
        }

        if (body.image) {
            const result = await this.fileService.uploadBase64Image('product', body.image);
            if (result.error) {
                throw new BadRequestException(result.error);
            }
            // Replace base64 string by file URI from FileService
            body.image = result.file.uri;
        } else {
            body.image = undefined;
        }

        // Update the product
        await Product.update(body, {
            where: { id: id }
        });
        const data = await Product.findByPk(id, {
            attributes: ['id', 'code', 'name', 'image', 'unit_price', 'created_at',
                [literal(`(SELECT COUNT(*) FROM order_details AS od WHERE od.product_id = "Product"."id" )`),
                    'total_sale',]],
            include: [
                {
                    model: ProductType,
                    attributes: ['id', 'name']
                },
                {
                    model: OrderDetails,
                    as: 'pod',
                    attributes: [],
                },
                {
                    model: User,
                    attributes: ['id', 'name', 'avatar'],
                }
            ],
        });
        // Retrieve and return the updated product
        return {
            data: data,
            message: 'Product has been updated.'
        };
    }

    // Method to delete a product by ID
    async delete(id: number): Promise<{ message: string }> {
        try {
            // Attempt to delete the product
            const rowsAffected = await Product.destroy({
                where: {
                    id: id
                }
            });

            // Check if the product was found and deleted
            if (rowsAffected === 0) {
                throw new NotFoundException('Product not found.');
            }

            return { message: 'This product has been deleted successfully.' };
        } catch (error) {
            // Handle any errors during the delete operation
            throw new BadRequestException(error.message ?? 'Something went wrong! Please try again later.', 'Error Delete');
        }
    }

}
