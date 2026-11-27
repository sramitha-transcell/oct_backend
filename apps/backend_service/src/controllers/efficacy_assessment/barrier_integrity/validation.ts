import { z } from 'zod';
import { apiResponse } from "@oct-backend/shared-utils";

const BlankResistanceSchema = z.object({
    values: z.array(z.number()).optional(),
    mean: z.number().optional(),
}).passthrough();

const BarrierResultItemSchema = z.object({
    sample_name: z.string().optional(),
    type: z.string().optional(),
    avg: z.number().optional(),
    std: z.number().optional(),
    sem: z.number().optional(),
    n: z.number().optional(),
}).passthrough();

const BarrierIntegritySchema = z.object({
    id: z.union([z.number(), z.string()]).optional(),
    project_id: z.union([z.number(), z.string()]).optional(),
    category: z.string().optional().default("efficacy_assessment"),
    input_payload: z.any().optional(),
    calculation_method: z.string().optional(),
    membrane_area: z.number().optional(),
    blank_resistance: BlankResistanceSchema.optional(),
    groups: z.array(z.string()).optional(),
    group_types: z.record(z.string(), z.any()).optional(),
    raw_resistance: z.record(z.string(), z.any()).optional(),
    sample_minus_blank: z.record(z.string(), z.any()).optional(),
    teer_values: z.record(z.string(), z.any()).optional(),
    results: z.array(BarrierResultItemSchema).optional(),
    graphs: z.record(z.string(), z.any()).optional(),
    status: z.string().optional(),
    is_active: z.boolean().optional(),
}).passthrough();

export default function validateBarrierIntegrity(req: any, res: any, next: any) {
    let payloadToValidate = (req.body?.data && typeof req.body.data === 'object' && !Array.isArray(req.body.data) && !req.body.calculation_method && !req.body.blank_resistance)
        ? { ...req.body.data, ...req.body }
        : req.body;

    const result: any = BarrierIntegritySchema.safeParse(payloadToValidate);
    if (!result.success) {
        const issues = result?.error?.issues || [];
        return res.status(500).json(apiResponse.FAILURE_RESP({}, issues, "Validation Failed"));
    }
    return next();
}

export { BarrierIntegritySchema };
