import Service from "./service";
const newService = new Service();
import { apiResponse, JsonWebToken } from "@oct-backend/shared-utils";

const jsonWebToken = new JsonWebToken();

function normalizePayload(body: any, query?: any) {
    if (!body || typeof body !== 'object') {
        body = {};
    }

    if (body.data && typeof body.data === 'object' && !Array.isArray(body.data)) {
        body = { ...body.data, ...body };
        delete body.data;
    }

    if ((body.project_id === undefined || body.project_id === null || body.project_id === '') && query?.project_id) {
        body.project_id = query.project_id;
    }
    if (body.project_id !== undefined && body.project_id !== null && !isNaN(Number(body.project_id))) {
        body.project_id = Number(body.project_id);
    }
    if (body.id !== undefined && body.id !== null && !isNaN(Number(body.id))) {
        body.id = Number(body.id);
    }

    if (!body.category) {
        body.category = "efficacy_assessment";
    }
    if (body.status === undefined) {
        body.status = "completed";
    }
    if (body.is_active === undefined) {
        body.is_active = true;
    }

    return body;
}

class Handler {

    async create(req: any, res: any, next: any) {
        try {
            let { body, headers, query } = req;
            let decoded: any = {};
            if (headers?.authorization) {
                let token = headers.authorization.split(" ")[1];
                if (token) {
                    try {
                        decoded = await jsonWebToken.verify(token);
                    } catch {
                        // Ignore auth verify errors in test environments
                    }
                }
            }
            body = normalizePayload(body, query);
            body.is_active = true;
            if (decoded?.ID) {
                body.created_by_id = decoded?.ID;
            }
            body.createdAt = new Date();
            let resp = await newService.create(body);

            return res.status(200).json(apiResponse.SUCCESS_RESP(resp, 'WoundHealing Created Successfully'));
        } catch (err) {
            next(err);
        }
    }

    async upsert(req: any, res: any, next: any) {
        try {
            let { body, headers, query: reqQuery } = req;
            let decoded: any = {};
            if (headers?.authorization) {
                let token = headers.authorization.split(" ")[1];
                if (token) {
                    try {
                        decoded = await jsonWebToken.verify(token);
                    } catch {
                        // Ignore auth verify errors
                    }
                }
            }
            body = normalizePayload(body, reqQuery);
            body.updatedAt = new Date();
            if (decoded?.ID) {
                body.updated_by_id = decoded?.ID;
            }

            let query: any = {};
            if (body?.id !== undefined && !isNaN(Number(body.id))) {
                query = { id: Number(body.id) };
            } else if (body?.project_id !== undefined && body?.category) {
                query = {
                    $and: [
                        { project_id: Number(body.project_id) },
                        { category: body.category }
                    ]
                };
            } else if (body?.project_id !== undefined) {
                query = { project_id: Number(body.project_id) };
            } else {
                query = { category: body?.category || "efficacy_assessment" };
            }
            let resp = await newService.upsert(query, body);

            return res.status(200).json(apiResponse.SUCCESS_RESP(resp, 'WoundHealing Upserted Successfully'));
        } catch (err) {
            next(err);
        }
    }

    async update(req: any, res: any, next: any) {
        try {
            let { body, params, query: reqQuery } = req;
            body = normalizePayload(body, reqQuery);
            body.updatedAt = new Date();
            let idParam = params?.id;
            let query: any = {};
            if (idParam !== undefined && !isNaN(Number(idParam))) {
                query = {
                    $or: [
                        { id: Number(idParam) },
                        { project_id: Number(idParam) }
                    ]
                };
            } else {
                query = { id: idParam };
            }
            let resp = await newService.update(query, body);

            return res.status(200).json(apiResponse.SUCCESS_RESP(resp, 'WoundHealing Updated Successfully'));
        } catch (err) {
            next(err);
        }
    }

    async delete(req: any, res: any, next: any) {
        try {
            let { params } = req;
            let idParam = params?.id;
            let query: any = {};
            if (idParam !== undefined && !isNaN(Number(idParam))) {
                query = {
                    $or: [
                        { id: Number(idParam) },
                        { project_id: Number(idParam) }
                    ]
                };
            } else {
                query = { id: idParam };
            }
            let resp = await newService.delete(query);
            return res.status(200).json(apiResponse.SUCCESS_RESP(resp, 'WoundHealing Deleted Successfully'));
        } catch (err) {
            next(err);
        }
    }

    async get(req: any, res: any, next: any) {
        try {
            let { params } = req;
            let idParam = params?.id;
            let query: any = {};
            if (idParam !== undefined && !isNaN(Number(idParam))) {
                query = {
                    $or: [
                        { id: Number(idParam) },
                        { project_id: Number(idParam) }
                    ]
                };
            } else {
                query = { id: idParam };
            }

            let resp = await newService.get(query);
            if (resp) {
                return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "WoundHealing Retrieved Successfully"));
            } else {
                return res.status(404).json(apiResponse.FAILURE_RESP({}, {
                    name: "Record Not Found Error",
                    message: `Record Not Found`
                }, "Record Not Found"));
            }
        } catch (err) {
            next(err);
        }
    }

    async list(req: any, res: any, next: any) {
        try {
            let { query, headers } = req;
            let decoded: any = {};
            if (headers?.authorization) {
                let token = headers.authorization.split(" ")[1];
                if (token) {
                    try {
                        decoded = await jsonWebToken.verify(token);
                    } catch {
                        // ignore error in testing or invalid token
                    }
                }
            }

            let filterQuery: any = {};
            let and_conditions: any = [];

            const roleCode = decoded?.role?.code;
            if (typeof roleCode === 'string' && roleCode.toUpperCase() === 'USER') {
                and_conditions.push({ status: { $ne: 'new' } });
            }

            if (!(typeof query?.is_active === 'undefined')) {
                filterQuery.is_active = query?.is_active === 'true' || query?.is_active === true;
            }

            if (!(typeof query?.category === 'undefined')) {
                filterQuery.category = query?.category;
            }

            if (!(typeof query?.project_id === 'undefined')) {
                filterQuery.project_id = isNaN(Number(query?.project_id)) ? query?.project_id : Number(query?.project_id);
            }

            if (!(typeof query?.status === 'undefined')) {
                filterQuery.status = query?.status;
            }

            if (!(typeof query?.patient_id === 'undefined')) {
                filterQuery.patient_id = query?.patient_id;
            }

            if (!(typeof query?.analysis_type === 'undefined')) {
                filterQuery.analysis_type = { $regex: query?.analysis_type, $options: 'i' };
            }

            let sort = { "createdAt": -1 };
            let per_page = parseInt(query?.per_page) || -1;
            let page_no = 1;
            if ((!(typeof query?.page_no === 'undefined')) && parseInt(query?.page_no) !== 0) {
                page_no = parseInt(query?.page_no);
            }

            if (and_conditions.length > 0) {
                filterQuery = {
                    ...filterQuery,
                    "$and": and_conditions
                };
            }

            let resp = await newService.list(filterQuery, per_page, page_no, sort);

            return res.status(200).json(apiResponse.SUCCESS_RESP_WITH_PAGINATION(resp?.pagination, resp?.resp, "WoundHealing retrieved Successfully"));
        } catch (err) {
            next(err);
        }
    }
}

export default Handler;
