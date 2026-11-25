import { z } from 'zod';
import { apiResponse } from "@oct-backend/shared-utils";

const HypersensitivitySchema = z.object({
    id: z.union([z.number(), z.string()]).optional(),
    project_id: z.union([z.number(), z.string()]).optional(),
    category: z.string().optional(),
    drug_name: z.string().optional(),
    batch_no: z.string().optional(),
    analysis_types: z.array(z.string()).optional(),
    input_images_received: z.number().optional(),
    results: z.any().optional(),
    errors: z.any().optional(),
    graphs: z.any().optional(),
    cd25_file: z.string().optional(),
    ifngamma_file: z.string().optional(),
    status: z.string().optional(),
    is_active: z.boolean().optional(),
    created_by_id: z.number().optional(),
    updated_by_id: z.number().optional(),
}).passthrough();

export default function validateHypersensitivity(req: any, res: any, next: any) {
    const payload = req.body?.data && typeof req.body.data === 'object' && !Array.isArray(req.body.data)
        ? { ...req.body.data, ...req.body }
        : req.body;
    const result: any = HypersensitivitySchema.safeParse(payload);
    if (!result.success) {
        const issues = result?.error?.issues || [];
        return res.status(500).json(apiResponse.FAILURE_RESP({}, issues, "Validation Failed"));
    }
    return next();
}
