import Service from "./service";
const newService = new Service();
import { apiResponse, JsonWebToken } from "@oct-backend/shared-utils";

const jsonWebToken = new JsonWebToken();

function normalizePayload(body: any, query?: any) {
    if (!body || typeof body !== 'object') {
        body = {};
    }

    // If payload is wrapped under data, unwrap
    if (body.data && typeof body.data === 'object' && !Array.isArray(body.data)) {
        body = {
            ...body.data,
            ...body
        };
        delete body.data;
    }

    // Query fallback for project_id
    if ((body.project_id === undefined || body.project_id === null || body.project_id === '') && query?.project_id) {
        body.project_id = isNaN(Number(query.project_id)) ? query.project_id : Number(query.project_id);
    }
    if (body.project_id !== undefined && body.project_id !== null && !isNaN(Number(body.project_id))) {
        body.project_id = Number(body.project_id);
    }

    // Query fallback for category / target_name
    if (!body.category && query?.category) {
        body.category = query.category;
    }
    if (!body.target_name && query?.target_name) {
        body.target_name = query.target_name;
    }

    if (body.id !== undefined && body.id !== null && !isNaN(Number(body.id))) {
        body.id = Number(body.id);
    }

    // Sync target_name <-> category
    if (body.target_name && !body.category) {
        body.category = body.target_name;
    } else if (body.category && !body.target_name) {
        body.target_name = body.category;
    }

    // Default category/target_name if still missing
    if (!body.category) {
        body.category = 'VEGF';
        body.target_name = 'VEGF';
    }

    // Deduce number_of_lanes if missing
    if (body.number_of_lanes === undefined) {
        if (Array.isArray(body.results)) {
            body.number_of_lanes = body.results.length;
        } else if (body.results && typeof body.results === 'object') {
            const firstKey = Object.keys(body.results)[0];
            if (firstKey && Array.isArray(body.results[firstKey])) {
                body.number_of_lanes = body.results[firstKey].length;
            }
        } else if (Array.isArray(body.lane_names)) {
            body.number_of_lanes = body.lane_names.length;
        }
    } else if (!isNaN(Number(body.number_of_lanes))) {
        body.number_of_lanes = Number(body.number_of_lanes);
    }

    if (!body.lane_names || !Array.isArray(body.lane_names)) {
        if (body.results && typeof body.results === 'object') {
            const firstKey = Object.keys(body.results)[0];
            if (firstKey && Array.isArray(body.results[firstKey])) {
                body.lane_names = body.results[firstKey].map((r: any, idx: number) => r.lane_name || `Lane ${idx + 1}`);
            }
        }
    }

    if (!body.selected_lanes || !Array.isArray(body.selected_lanes)) {
        if (body.number_of_lanes) {
            body.selected_lanes = Array.from({ length: body.number_of_lanes }, (_, i) => i + 1);
        }
    }

    if (!body.warnings || !Array.isArray(body.warnings)) {
        body.warnings = [];
    }

    // Default status & is_active
    if (body.status === undefined) {
        body.status = 'completed';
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
                        // ignore error in testing or invalid token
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

            return res.status(200).json(apiResponse.SUCCESS_RESP(resp, 'GrowthFactorQuantification Created Successfully'));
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
                        // ignore error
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
            } else if (body?.project_id !== undefined && (body?.category || body?.target_name)) {
                const targetVal = body.category || body.target_name;
                query = {
                    $and: [
                        { project_id: Number(body.project_id) },
                        {
                            $or: [
                                { category: targetVal },
                                { category: targetVal.toLowerCase() },
                                { target_name: targetVal },
                                { target_name: new RegExp(`^${targetVal}$`, 'i') }
                            ]
                        }
                    ]
                };
            } else if (body?.project_id !== undefined) {
                query = { project_id: Number(body.project_id) };
            } else {
                query = { category: body?.category };
            }

            let resp = await newService.upsert(query, body);

            return res.status(200).json(apiResponse.SUCCESS_RESP(resp, 'GrowthFactorQuantification Upserted Successfully'));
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

            return res.status(200).json(apiResponse.SUCCESS_RESP(resp, 'GrowthFactorQuantification Updated Successfully'));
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
            return res.status(200).json(apiResponse.SUCCESS_RESP(resp, 'GrowthFactorQuantification Deleted Successfully'));
        } catch (err) {
            next(err);
        }
    }

    async get(req: any, res: any, next: any) {
        try {
            let { params, query: reqQuery } = req;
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

            if (reqQuery?.category || reqQuery?.target_name) {
                const target = reqQuery.target_name || reqQuery.category;
                const targetCondition = {
                    $or: [
                        { category: target },
                        { category: target.toLowerCase() },
                        { target_name: target },
                        { target_name: new RegExp(`^${target}$`, 'i') }
                    ]
                };
                query = {
                    $and: [
                        query,
                        targetCondition
                    ]
                };
            }

            let resp = await newService.get(query);
            if (resp) {
                return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "GrowthFactorQuantification Retrieved Successfully"));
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
            let { query } = req;
            let filterQuery: any = {};
            let and_conditions: any = [];

            if (!(typeof query?.is_active === 'undefined')) {
                filterQuery.is_active = query?.is_active === 'true' || query?.is_active === true;
            }

            if (query?.category || query?.target_name) {
                const target = query.target_name || query.category;
                and_conditions.push({
                    $or: [
                        { category: target },
                        { category: target.toLowerCase() },
                        { target_name: target },
                        { target_name: new RegExp(`^${target}$`, 'i') }
                    ]
                });
            }

            if (!(typeof query?.project_id === 'undefined')) {
                filterQuery.project_id = isNaN(Number(query?.project_id)) ? query?.project_id : Number(query?.project_id);
            }

            if (!(typeof query?.status === 'undefined')) {
                filterQuery.status = query?.status;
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

            return res.status(200).json(apiResponse.SUCCESS_RESP_WITH_PAGINATION(resp?.pagination, resp?.resp, "GrowthFactorQuantification retrieved Successfully"));
        } catch (err) {
            next(err);
        }
    }
}

export default Handler;
