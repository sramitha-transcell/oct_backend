import { z } from 'zod';
import { apiResponse } from '@oct-backend/shared-utils';

export const LoginSchema = z.object({
    user_name: z.string().optional(),
    username: z.string().optional(),
    email: z.string().optional(),
    password: z.string().min(1, 'Password is required'),
    role: z.string().optional(),
    keep_logged_in: z.boolean().optional(),
}).refine(data => !!(data.user_name || data.username || data.email), {
    message: 'user_name or email is required',
    path: ['user_name'],
});

export function validateLogin(req: any, res: any, next: any) {
    const result = LoginSchema.safeParse(req.body);
    if (!result.success) {
        const issues = result.error.issues || [];
        return res.status(400).json(
            apiResponse.FAILURE_RESP({}, issues, issues[0]?.message || 'Validation failed')
        );
    }
    // Normalize user_name if client passed email or username
    if (!req.body.user_name) {
        req.body.user_name = req.body.username || req.body.email;
    }
    return next();
}

export const CreateUserSchema = z.object({
    first_name: z.string().optional().default(''),
    last_name: z.string().optional().default(''),
    user_name: z.string().optional(),
    username: z.string().optional(),
    password: z.string().min(1, 'Password is required'),
    email: z.string().email('Invalid email address').optional().or(z.literal('')),
    mobile_number: z.string().optional().default(''),
    role: z.any().optional().default({}),
    profile_image: z.string().optional().default(''),
    created_by_id: z.union([z.number(), z.string().regex(/^\d+$/).transform(Number)]).optional(),
    is_active: z.boolean().optional().default(true),
});

export function validateCreateUser(req: any, res: any, next: any) {
    const result = CreateUserSchema.safeParse(req.body);
    if (!result.success) {
        const issues = result.error.issues || [];
        return res.status(400).json(
            apiResponse.FAILURE_RESP({}, issues, issues[0]?.message || 'Validation failed')
        );
    }
    if (!req.body.user_name && req.body.username) {
        req.body.user_name = req.body.username;
    }
    return next();
}

export const UpdateUserSchema = z.object({
    first_name: z.string().optional(),
    last_name: z.string().optional(),
    user_name: z.string().optional(),
    username: z.string().optional(),
    password: z.string().optional(),
    email: z.string().optional(),
    mobile_number: z.string().optional(),
    role: z.any().optional(),
    profile_image: z.string().optional(),
    is_active: z.boolean().optional(),
});

export function validateUpdateUser(req: any, res: any, next: any) {
    const result = UpdateUserSchema.safeParse(req.body);
    if (!result.success) {
        const issues = result.error.issues || [];
        return res.status(400).json(
            apiResponse.FAILURE_RESP({}, issues, issues[0]?.message || 'Validation failed')
        );
    }
    return next();
}

export default {
    validateLogin,
    validateCreateUser,
    validateUpdateUser,
};
