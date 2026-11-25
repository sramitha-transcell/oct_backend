import { z } from 'zod';
import { apiResponse } from "@oct-backend/shared-utils";

const NociceptionAssaySchema = z.object({
    id: z.union([z.number(), z.string()]).optional(),
    project_id: z.union([z.number(), z.string()]).optional(),
    category: z.string().optional().default("mechanistic_analysis"),
    calculation_method: z.string().optional(),
    control_group: z.string().optional(),
    reference_gene: z.string().optional(),
    batches: z.array(z.string()).optional(),
    skipped_sheets: z.array(z.string()).optional(),
    formulas: z.any().optional(),
    results: z.any().optional(),
    graph: z.any().optional(),
    notes: z.array(z.string()).optional(),
    file: z.any().optional(),
    status: z.string().optional(),
    is_active: z.boolean().optional(),
}).passthrough();

export default function validateNociceptionAssay(req: any, res: any, next: any) {
    let payloadToValidate = (req.body?.data && typeof req.body.data === 'object' && !Array.isArray(req.body.data) && !req.body.calculation_method && !req.body.control_group)
        ? { ...req.body.data, ...req.body }
        : req.body;

    const result: any = NociceptionAssaySchema.safeParse(payloadToValidate);
    if (!result.success) {
        const issues = result?.error?.issues || [];
        return res.status(500).json(apiResponse.FAILURE_RESP({}, issues, "Validation Failed"));
    }
    return next();
}
