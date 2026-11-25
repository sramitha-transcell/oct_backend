import { z } from 'zod';
import { apiResponse } from "@oct-backend/shared-utils";

const ReplicateItemSchema = z.object({
    replicate: z.string().optional(),
    target_ct: z.union([z.number(), z.string(), z.null()]).optional(),
    positive_control_ct: z.union([z.number(), z.string(), z.null()]).optional(),
    negative_control_ct: z.union([z.number(), z.string(), z.null()]).optional(),
    result: z.string().optional(),
}).passthrough();

const MycoplasmaTestingSchema = z.object({
    id: z.union([z.number(), z.string()]).optional(),
    project_id: z.union([z.number(), z.string()]).optional(),
    category: z.string().optional(),
    sample_id: z.string().optional(),
    result: z.string().optional(),
    replicates: z.array(ReplicateItemSchema).optional(),
    internal_control_ct: z.union([z.number(), z.string(), z.null()]).optional(),
    extraction_blank: z.string().nullable().optional(),
    warnings: z.array(z.any()).optional(),
    status: z.string().optional(),
    is_active: z.boolean().optional(),
}).passthrough();

export default function validateMycoplasmaTesting(req: any, res: any, next: any) {
    const result: any = MycoplasmaTestingSchema.safeParse(req.body);
    if (!result.success) {
        const issues = result?.error?.issues || [];
        return res.status(500).json(apiResponse.FAILURE_RESP({}, issues, "Validation Failed"));
    }
    return next();
}

export { MycoplasmaTestingSchema };
