import { RoleEnum } from "@app/enums/role.enum";

import Role from "src/app/models/user/role.model";
import UserRoles from "src/app/models/user/user_roles.model";
import User from "src/app/models/user/user.model";

export class UserSeeder {

    public static seed = async () => {
        try {
            
            await UserSeeder.seedRoles();
            await UserSeeder.seedUsers();
            await UserSeeder.seedUserRoles();

        } catch (error) {
            // console.error('\x1b[31m\nError seeding data user:', error);
        }
    }

    private static async seedRoles() {
        try {
            
            await Role.bulkCreate(data.roles);
            console.log('\x1b[32mRoles data inserted successfully.');

        } catch (error) {

            console.error('\x1b[31m\nError seeding roles:', error);
            throw error;

        }
    }

    private static async seedUsers() {
        try {
            await User.bulkCreate(data.users);
            console.log('\x1b[32mUsers data inserted successfully.');
        } catch (error) {
            console.error('Error seeding users:', error);
            throw error;
        }
    }

    private static async seedUserRoles() {
        try {
            await UserRoles.bulkCreate(data.user_roles);
            console.log('\x1b[32mUser Roles data inserted successfully.');
        } catch (error) {
            console.error('Error seeding user roles:', error);
            throw error;
        }
    }

}

// Mock-data
const data = {
    roles: [{ name: 'អ្នកគ្រប់គ្រង', slug: 'admin' }, { name: 'អ្នកគិតប្រាក់', slug: 'cashier' }],
    users: [
        {
            name: 'Ngim Panha',
            phone: '0966817805',
            email: 'ngimpanha0@gmail.com',
            password: 'ngimpanha0',
            avatar: 'static/pos/user/avatar.png',
            creator_id: 1,
            created_at: new Date(),
            updated_at: new Date(),
        },
        {
            name: 'Mitzi Tei',
            phone: '081642940',
            email: 'mitziisntsweetashoney@gmail.com',
            password: 'mit642940',
            avatar: 'static/pos/user/avatar.png',
            creator_id: 1,
            created_at: new Date(),
            updated_at: new Date(),
        },
        {
            name: 'Ly Ka',
            phone: '0964990117',
            email: 'vichika16112006@gmail.com',
            password: 'vichi4990117',
            avatar: 'static/pos/user/avatar.png',
            creator_id: 1,
            created_at: new Date(),
            updated_at: new Date(),
        },
        {
            name: 'Alex Chantra',
            phone: '0977316777',
            email: 'mitziisntsweetashoney@gmail.com',
            password: 'alex16777',
            avatar: 'static/pos/user/avatar.png',
            creator_id: 1,
            created_at: new Date(),
            updated_at: new Date(),
        },
        {
            name: 'Jennie Jen',
            phone: '010636809',
            email: 'vichika16112006@gmail.com',
            password: 'jennie636809',
            avatar: 'static/pos/user/avatar.png',
            creator_id: 1,
            created_at: new Date(),
            updated_at: new Date(),
        },
        {
            name: 'Lily Lilang',
            phone: '0167372210',
            email: 'vichika16112006@gmail.com',
            password: 'lily2210',
            avatar: 'static/pos/user/avatar.png',
            creator_id: 1,
            created_at: new Date(),
            updated_at: new Date(),
        },
    ],
    user_roles: [
        { user_id: 1, role_id: RoleEnum.ADMIN, added_id: 1, created_at: new Date(), is_default: true },
        { user_id: 1, role_id: RoleEnum.CASHIER, added_id: 1, created_at: new Date() },
        { user_id: 2, role_id: RoleEnum.CASHIER, added_id: 1, created_at: new Date(), is_default: true },
        { user_id: 3, role_id: RoleEnum.CASHIER, added_id: 1, created_at: new Date(), is_default: true },
        { user_id: 4, role_id: RoleEnum.CASHIER, added_id: 1, created_at: new Date() },
        { user_id: 5, role_id: RoleEnum.CASHIER, added_id: 1, created_at: new Date(), is_default: true },
        { user_id: 6, role_id: RoleEnum.CASHIER, added_id: 1, created_at: new Date(), is_default: true },
    ],
};
