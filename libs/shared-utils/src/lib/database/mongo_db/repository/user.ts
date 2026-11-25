import { User } from '../models/user';
import {
    createDocument,
    updateDocument,
    deleteDocument,
    getOne,
    listDocuments,
    getPagination,
    upsertDocument,
} from './common_repository';

const CreateUser = async (data: any) => {
    if (!data.id) {
        const latestDocument: any = await User.findOne({}, {}, { sort: { id: -1 } });
        data.id = latestDocument && latestDocument.id ? latestDocument.id + 1 : 1;
    }
    if (data.is_active === undefined) {
        data.is_active = true;
    }
    return await createDocument(User, data);
};

const UpdateUser = async (query: any, data: any) => {
    const updateData = { ...data };
    delete updateData.id;
    delete updateData._id;
    return await updateDocument(User, query, updateData);
};

const DeleteUser = async (query: any) => {
    return await deleteDocument(User, query);
};

const GetUser = async (query: any, projection?: any) => {
    return await getOne(User, query, projection);
};

const ListUsers = async (
    query: any,
    perPage = 20,
    pageNo = 1,
    sort: any = { createdAt: -1 },
    projection?: any
) => {
    const resp = await listDocuments(User, query, perPage, pageNo, sort, projection);
    const pagination = await getPagination(User, query, perPage, pageNo);
    return { resp, pagination };
};

const GetPaginationForUser = async (query: any, perPage = 20, pageNo = 1) => {
    return await getPagination(User, query, perPage, pageNo);
};

const UpsertUser = async (query: any, data: any) => {
    const updateData = { ...data };
    if (!updateData.id) {
        const existing: any = await User.findOne(query);
        if (!existing) {
            const latestDocument: any = await User.findOne({}, {}, { sort: { id: -1 } });
            updateData.id = latestDocument && latestDocument.id ? latestDocument.id + 1 : 1;
        }
    }
    return await upsertDocument(User, query, updateData);
};

export {
    CreateUser,
    UpdateUser,
    DeleteUser,
    GetUser,
    ListUsers,
    GetPaginationForUser,
    UpsertUser,
};

export default {
    CreateUser,
    UpdateUser,
    DeleteUser,
    GetUser,
    ListUsers,
    GetPaginationForUser,
    UpsertUser,
};
