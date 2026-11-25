import {
    CreateUser,
    UpdateUser,
    DeleteUser,
    GetUser,
    ListUsers,
    GetPaginationForUser,
    UpsertUser,
} from '@oct-backend/shared-utils';

class UserService {
    async create(data: any) {
        try {
            return await CreateUser(data);
        } catch (err) {
            console.log("Error in UserService.create ====>>>", err);
            throw err;
        }
    }

    async upsert(query: any, data: any) {
        try {
            return await UpsertUser(query, data);
        } catch (err) {
            console.log("Error in UserService.upsert ====>>>", err);
            throw err;
        }
    }

    async update(query: any, data: any) {
        try {
            return await UpdateUser(query, data);
        } catch (err) {
            console.log("Error in UserService.update ====>>>", err);
            throw err;
        }
    }

    async delete(query: any) {
        try {
            return await DeleteUser(query);
        } catch (err) {
            console.log("Error in UserService.delete ====>>>", err);
            throw err;
        }
    }

    async get(query: any, projection?: any) {
        try {
            return await GetUser(query, projection);
        } catch (err) {
            console.log("Error in UserService.get ====>>>", err);
            throw err;
        }
    }

    async getScellcareLead(query: any, projection?: any) {
        try {
            return await GetUser(query, projection);
        } catch (err) {
            console.log("Error in UserService.getScellcareLead ====>>>", err);
            throw err;
        }
    }

    async list(
        query: any,
        perPage = 20,
        pageNo = 1,
        sort: any = { createdAt: -1 },
        projection?: any
    ) {
        try {
            return await ListUsers(query, perPage, pageNo, sort, projection);
        } catch (err) {
            console.log("Error in UserService.list ====>>>", err);
            throw err;
        }
    }

    async getPagination(query: any, perPage = 20, pageNo = 1) {
        try {
            return await GetPaginationForUser(query, perPage, pageNo);
        } catch (err) {
            console.log("Error in UserService.getPagination ====>>>", err);
            throw err;
        }
    }
}

export default UserService;
