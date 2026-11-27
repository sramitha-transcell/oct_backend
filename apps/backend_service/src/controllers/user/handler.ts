import Service from './service';
const newService = new Service();
import { apiResponse, JsonWebToken } from '@oct-backend/shared-utils';
import GlobalEnv from '../../config/env';

const jsonWebToken = new JsonWebToken();

class Handler {
    async login(req: any, res: any, next: any) {
        try {
            const { body } = req;
            console.log("Body in login handler ======>>>> ", body);

            const identifier = body?.user_name || body?.username || body?.email;

            // Try to find user by user_name first, then by email
            const userQuery = {
                $or: [
                    { user_name: identifier },
                    { email: identifier }
                ]
            };

            let resp: any;
            if (body?.role && body?.role !== "" && body?.role !== "SCELLCARE_LEAD") {
                resp = await newService.get(userQuery);
            } else if (body?.role && body?.role === "SCELLCARE_LEAD") {
                resp = await newService.getScellcareLead(userQuery);
            } else {
                resp = await newService.get(userQuery);
            }

            if (!resp) {
                return res.status(404).json(apiResponse.FAILURE_RESP({}, {
                    name: "User Not Found",
                    message: "User not found"
                }, "User not found"));
            }

            if (resp?.is_active === false) {
                return res.status(404).json(apiResponse.FAILURE_RESP({}, {
                    name: "User is Inactive",
                    message: "User is Inactive"
                }, "User is Inactive"));
            }

            // Check password separately
            if (resp?.password !== body?.password) {
                return res.status(500).json(apiResponse.FAILURE_RESP({}, {
                    name: "Invalid Credential",
                    message: "Invalid Username or Password"
                }, "Invalid Username or Password"));
            }

            const data: any = {};
            let final_name = '';
            if (body?.role !== "SCELLCARE_LEAD") {
                final_name = `${resp?.first_name || ''} ${resp?.last_name || ''}`.trim();
            } else {
                final_name = resp?.mother_name || `${resp?.first_name || ''} ${resp?.last_name || ''}`.trim();
            }

            data.payload = {
                ID: resp?.id,
                role: resp?.role,
                name: final_name,
                email: resp?.email,
                mobile_number: resp?.mobile_number
            };

            if (body?.keep_logged_in) {
                data.exp = "30d";
            } else {
                const expirationTime = GlobalEnv.EXPIRY_TIME || "1d";
                data.exp = expirationTime;
            }

            const token = await jsonWebToken.sign(data);
            const response = {
                id: resp?.id,
                role: resp?.role,
                name: final_name,
                email: resp?.email,
                mobile_number: resp?.mobile_number,
                username: resp?.user_name || "",
                profile_image: resp?.profile_image || "",
                token: token
            };

            return res.status(200).json(apiResponse.SUCCESS_RESP(response, "Login Successfully"));
        } catch (err) {
            console.log("Handler Error in login===========>>>> ", err);
            return res.status(500).json(apiResponse.FAILURE_RESP({}, {
                name: "Handler Error",
                message: `${err}`
            }, "Handler error"));
        }
    }

    async create(req: any, res: any, next: any) {
        try {
            const { body, headers } = req;
            if (headers?.authorization) {
                const token = headers.authorization.split(" ")[1];
                if (token) {
                    try {
                        const decoded = await jsonWebToken.verify(token);
                        if (decoded?.ID && !body.created_by_id) {
                            body.created_by_id = decoded.ID;
                        }
                    } catch {
                        // ignore
                    }
                }
            }

            // Ensure username normalization
            if (!body.user_name && body.username) {
                body.user_name = body.username;
            }

            // Check if user already exists
            const existingChecks: any[] = [];
            if (body.user_name) {
                existingChecks.push({ user_name: body.user_name });
            }
            if (body.email) {
                existingChecks.push({ email: body.email });
            }

            if (existingChecks.length > 0) {
                const existingUser = await newService.get({ $or: existingChecks });
                if (existingUser) {
                    const conflictField = existingUser.user_name === body.user_name ? "Username" : "Email";
                    return res.status(409).json(apiResponse.FAILURE_RESP({}, {
                        name: "Conflict Error",
                        message: `${conflictField} already exists`
                    }, `${conflictField} already exists`));
                }
            }

            body.is_active = body.is_active !== undefined ? body.is_active : true;
            body.createdAt = new Date();

            const resp = await newService.create(body);
            return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "User Created Successfully"));
        } catch (err: any) {
            if (err?.code === 11000) {
                return res.status(409).json(apiResponse.FAILURE_RESP({}, {
                    name: "Duplicate Key Error",
                    message: "User with this username or email already exists"
                }, "User already exists"));
            }
            next(err);
        }
    }

    async get(req: any, res: any, next: any) {
        try {
            const { params } = req;
            const query = isNaN(Number(params?.id)) ? { _id: params?.id } : { id: Number(params?.id) };

            const resp = await newService.get(query);
            if (resp) {
                return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "User Retrieved Successfully"));
            } else {
                return res.status(404).json(apiResponse.FAILURE_RESP({}, {
                    name: "Record Not Found Error",
                    message: "User Not Found"
                }, "User Not Found"));
            }
        } catch (err) {
            next(err);
        }
    }

    async list(req: any, res: any, next: any) {
        try {
            const { query } = req;
            let filterQuery: any = {};
            const and_conditions: any[] = [];

            if (query?.is_active !== undefined) {
                filterQuery.is_active = query.is_active === 'true' || query.is_active === true;
            }

            if (query?.role !== undefined) {
                filterQuery.role = query.role;
            }

            if (query?.search) {
                const searchRegex = { $regex: query.search, $options: 'i' };
                and_conditions.push({
                    $or: [
                        { first_name: searchRegex },
                        { last_name: searchRegex },
                        { user_name: searchRegex },
                        { email: searchRegex },
                        { mobile_number: searchRegex }
                    ]
                });
            }

            if (and_conditions.length > 0) {
                filterQuery = { ...filterQuery, $and: and_conditions };
            }

            const sort = { createdAt: -1 };
            const per_page = parseInt(query?.per_page) || 20;
            let page_no = 1;
            if (query?.page_no !== undefined && parseInt(query.page_no) !== 0) {
                page_no = parseInt(query.page_no);
            }

            const resp = await newService.list(filterQuery, per_page, page_no, sort);
            return res.status(200).json(apiResponse.SUCCESS_RESP_WITH_PAGINATION(resp?.pagination, resp?.resp, "Users Retrieved Successfully"));
        } catch (err) {
            next(err);
        }
    }

    async update(req: any, res: any, next: any) {
        try {
            const { body, params } = req;
            body.updatedAt = new Date();
            const query = isNaN(Number(params?.id)) ? { _id: params?.id } : { id: Number(params?.id) };

            if (!body.user_name && body.username) {
                body.user_name = body.username;
            }

            const resp = await newService.update(query, body);
            return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "User Updated Successfully"));
        } catch (err) {
            next(err);
        }
    }

    async delete(req: any, res: any, next: any) {
        try {
            const { params } = req;
            const query = isNaN(Number(params?.id)) ? { _id: params?.id } : { id: Number(params?.id) };

            const resp = await newService.delete(query);
            return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "User Deleted Successfully"));
        } catch (err) {
            next(err);
        }
    }

    async upsert(req: any, res: any, next: any) {
        try {
            const { body } = req;
            body.updatedAt = new Date();

            let query: any = {};
            if (body?.id) {
                query = { id: body.id };
            } else if (body?.user_name || body?.username) {
                query = { user_name: body.user_name || body.username };
            } else if (body?.email) {
                query = { email: body.email };
            } else {
                return res.status(400).json(apiResponse.FAILURE_RESP({}, {
                    name: "Bad Request",
                    message: "id, user_name or email required for upsert"
                }, "Missing identifier for upsert"));
            }

            const resp = await newService.upsert(query, body);
            return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "User Upserted Successfully"));
        } catch (err) {
            next(err);
        }
    }
}

export default Handler;
