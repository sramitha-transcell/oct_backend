import Service from "./service";
const newService = new Service();
import { apiResponse, JsonWebToken } from "@oct-backend/shared-utils";

const jsonWebToken = new JsonWebToken();

const normalizeMycoplasmaPayload = (data: any, query?: any) => {
    if (!data || typeof data !== 'object') {
        data = {};
    }

    // If payload is wrapped under data, unwrap
    if (data.data && typeof data.data === 'object' && !Array.isArray(data.data)) {
        data = {
            ...data.data,
            ...data
        };
        delete data.data;
    }

    // Fallbacks from query
    if ((data.project_id === undefined || data.project_id === null || data.project_id === '') && query?.project_id) {
        data.project_id = isNaN(Number(query.project_id)) ? query.project_id : Number(query.project_id);
    }
    if (data.project_id !== undefined && data.project_id !== null && !isNaN(Number(data.project_id))) {
        data.project_id = Number(data.project_id);
    }
    if (!data.category && query?.category) {
        data.category = query.category;
    }
    if (!data.category) {
        data.category = 'safety_assessment';
    }

    // Normalize replicates
    if (data.replicates && Array.isArray(data.replicates)) {
        data.replicates = data.replicates.map((rep: any) => ({
            replicate: rep.replicate || rep.name,
            target_ct: rep.target_ct !== undefined ? rep.target_ct : null,
            positive_control_ct: rep.positive_control_ct !== undefined ? rep.positive_control_ct : null,
            negative_control_ct: rep.negative_control_ct !== undefined ? rep.negative_control_ct : null,
            result: rep.result || 'Not detected'
        }));
    } else {
        data.replicates = [];
    }

    if (data.internal_control_ct === undefined) {
        data.internal_control_ct = null;
    }

    if (!data.warnings || !Array.isArray(data.warnings)) {
        data.warnings = [];
    }

    if (!data.status) {
        data.status = 'completed';
    }

    return data;
};

class Handler {

    async create(req: any, res: any, next: any) {
        try {
            let { body, headers, query } = req;
            body = normalizeMycoplasmaPayload(body, query);
            if (headers?.authorization) {
                let token = headers.authorization.split(" ")[1];
                if (token) {
                    try {
                        let decoded = await jsonWebToken.verify(token);
                        body.created_by_id = decoded?.ID;
                    } catch {
                        // Ignore auth verify errors in test environments
                    }
                }
            }
            if (!body?.project_id && query?.project_id) {
                body.project_id = query.project_id;
            }
            if (!body?.category) {
                body.category = "safety_assessment";
            }
            body.is_active = true;
            body.createdAt = new Date();
            let resp = await newService.create(body);

            return res.status(200).json(apiResponse.SUCCESS_RESP(resp, 'MycoplasmaTesting Created Successfully'));
        } catch (err) {
            next(err);
        }
    }

    async upsert(req: any, res: any, next: any) {
        try {
            let { body, query } = req;
            body = normalizeMycoplasmaPayload(body, query);
            body.updatedAt = new Date();
            let filterQuery: any = {};
            if (body?.id) {
                filterQuery.id = body.id;
            } else if (body?.category && body?.project_id) {
                filterQuery = {
                    "$and": [
                        { "category": body?.category },
                        { "project_id": body?.project_id }
                    ]
                };
            } else if (body?.project_id) {
                filterQuery = {
                    "$and": [
                        { "category": body?.category || "safety_assessment" },
                        { "project_id": body?.project_id }
                    ]
                };
            } else {
                filterQuery = { "category": body?.category || "safety_assessment" };
            }
            let resp = await newService.upsert(filterQuery, body);

            return res.status(200).json(apiResponse.SUCCESS_RESP(resp, 'MycoplasmaTesting Upserted Successfully'));
        } catch (err) {
            next(err);
        }
    }

    async update(req: any, res: any, next: any) {
        try {
            let { body, params, query } = req;
            body = normalizeMycoplasmaPayload(body, query);
            body.updatedAt = new Date();
            const targetId = params?.id !== undefined
                ? (!isNaN(Number(params.id)) ? Number(params.id) : params.id)
                : (body?.id !== undefined ? (!isNaN(Number(body.id)) ? Number(body.id) : body.id) : undefined);
            let filterQuery = {
                "id": targetId
            };
            let resp = await newService.update(filterQuery, body);

            return res.status(200).json(apiResponse.SUCCESS_RESP(resp, 'MycoplasmaTesting Updated Successfully'));
        } catch (err) {
            next(err);
        }
    }

    async delete(req: any, res: any, next: any) {
        try {
            let { params } = req;
            let query = {
                "id": !isNaN(Number(params?.id)) ? Number(params.id) : params?.id
            };
            let resp = await newService.delete(query);
            return res.status(200).json(apiResponse.SUCCESS_RESP(resp, 'MycoplasmaTesting Deleted Successfully'));
        } catch (err) {
            next(err);
        }
    }

    async get(req: any, res: any, next: any) {
        try {
            let { params } = req;
            let query = {
                "id": !isNaN(Number(params?.id)) ? Number(params.id) : params?.id
            };
            
            let resp = await newService.get(query);
            if (resp) {
                return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "MycoplasmaTesting Retrieved Successfully"));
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

            if (!(typeof query?.sample_id === 'undefined')) {
                filterQuery.sample_id = query?.sample_id;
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

            return res.status(200).json(apiResponse.SUCCESS_RESP_WITH_PAGINATION(resp?.pagination, resp?.resp, "MycoplasmaTesting retrieved Successfully"));
        } catch (err) {
            next(err);
        }
    }
}

export default Handler;

