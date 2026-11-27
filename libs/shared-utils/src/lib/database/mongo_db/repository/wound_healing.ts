import mongoose from 'mongoose';
import { WoundHealing } from '../models/wound_healing';
import { Project } from '../models/project';

const normalizeQuery = (query: any) => {
    const normalized = { ...query };
    if (normalized.id !== undefined && !isNaN(Number(normalized.id))) {
        normalized.id = Number(normalized.id);
    }
    if (normalized.project_id !== undefined && !isNaN(Number(normalized.project_id))) {
        normalized.project_id = Number(normalized.project_id);
    }
    if (Array.isArray(normalized.$or)) {
        normalized.$or = normalized.$or.map((cond: any) => {
            const c = { ...cond };
            if (c.id !== undefined && !isNaN(Number(c.id))) {
                c.id = Number(c.id);
            }
            if (c.project_id !== undefined && !isNaN(Number(c.project_id))) {
                c.project_id = Number(c.project_id);
            }
            return c;
        });
    }
    if (Array.isArray(normalized.$and)) {
        normalized.$and = normalized.$and.map((cond: any) => {
            const c = { ...cond };
            if (c.id !== undefined && !isNaN(Number(c.id))) {
                c.id = Number(c.id);
            }
            if (c.project_id !== undefined && !isNaN(Number(c.project_id))) {
                c.project_id = Number(c.project_id);
            }
            return c;
        });
    }
    return normalized;
};

const buildWoundHealingAggregationPipeline = (
    query: any,
    sort: any,
    skip?: number,
    limit?: number,
    excludeHeavyFields: boolean = false
) => {
    const projectCollection = Project.collection.collectionName;
    const normalizedQuery = normalizeQuery(query);

    const projectStage: Record<string, any> = {
        _id: 0,
        id: '$id',
        project_id: '$project_id',
        category: '$category',
        analysis_type: '$analysis_type',
        patient_id: '$patient_id',
        app_inputs: '$app_inputs',
        image_count: '$image_count',
        status: '$status',
        is_active: '$is_active',
        created_by_id: '$created_by_id',
        updated_by_id: '$updated_by_id',
        createdAt: '$createdAt',
        updatedAt: '$updatedAt',
        project: {
            $cond: {
                if: { $ifNull: ['$project_details', false] },
                then: {
                    id: '$project_details.id',
                    project_name: '$project_details.project_name',
                    project_unique_id: '$project_details.project_unique_id',
                    batch_no: '$project_details.batch_no',
                    experimental_model: '$project_details.experimental_model',
                    test_drug: '$project_details.test_drug',
                    reference_drug: '$project_details.reference_drug',
                    status: '$project_details.status',
                    is_active: '$project_details.is_active',
                },
                else: null,
            },
        },
    };

    if (!excludeHeavyFields) {
        projectStage.calculation_method = '$calculation_method';
        projectStage.images = '$images';
        projectStage.results = '$results';
        projectStage.graphs = '$graphs';
        projectStage.detected_wound_images = '$detected_wound_images';
        projectStage.output_images = '$output_images';
    }

    const pipeline: mongoose.PipelineStage[] = [
        { $match: normalizedQuery },
        {
            $lookup: {
                from: projectCollection,
                localField: 'project_id',
                foreignField: 'id',
                as: 'project_details',
            },
        },
        {
            $unwind: {
                path: '$project_details',
                preserveNullAndEmptyArrays: true,
            },
        },
        {
            $project: projectStage,
        },
    ];

    if (sort && Object.keys(sort).length) {
        pipeline.push({ $sort: sort });
    }

    if (typeof skip === 'number' && skip > 0) {
        pipeline.push({ $skip: skip });
    }

    if (typeof limit === 'number' && limit > 0) {
        pipeline.push({ $limit: limit });
    }

    return pipeline;
};

const CreateWoundHealing = async (data: any) => {
    return await WoundHealing.create(data);
};

const UpdateWoundHealing = async (query: any, data: any) => {
    const normalizedQuery = normalizeQuery(query);
    return await WoundHealing.findOneAndUpdate(normalizedQuery, data, { new: true });
};

const DeleteWoundHealing = async (query: any) => {
    const normalizedQuery = normalizeQuery(query);
    return await WoundHealing.deleteOne(normalizedQuery);
};

const GetWoundHealing = async (query: any) => {
    const data = await WoundHealing.aggregate(
        buildWoundHealingAggregationPipeline(query, { createdAt: -1 }, 0, 1)
    ).exec();
    return data && data.length > 0 ? data[0] : null;
};

const ListWoundHealing = async (query: any, per_page: number, page_no: number, sort: any) => {
    const normalizedQuery = normalizeQuery(query);

    const total_record = await WoundHealing.countDocuments(normalizedQuery);

    if (per_page === -1) {
        const resp = await WoundHealing.aggregate(
            buildWoundHealingAggregationPipeline(query, sort, undefined, undefined, true)
        ).exec();

        const pagination = {
            per_page: total_record,
            page_no: 1,
            total_rows: total_record,
            total_pages: 1,
        };

        return { resp, pagination };
    }

    const skip_record = (page_no - 1) * per_page;

    const resp = await WoundHealing.aggregate(
        buildWoundHealingAggregationPipeline(query, sort, skip_record, per_page, true)
    ).exec();

    const total_pages = Math.ceil(total_record / per_page);

    const pagination = {
        per_page,
        page_no,
        total_rows: total_record,
        total_pages,
    };

    return { resp, pagination };
};

const GetPaginationForWoundHealing = async (query: any, per_page: number, page_no: number) => {
    const normalizedQuery = normalizeQuery(query);
    const total_record = await WoundHealing.countDocuments(normalizedQuery);

    if (per_page === -1) {
        return {
            per_page: total_record,
            page_no: 1,
            total_rows: total_record,
            total_pages: 1,
        };
    }

    const total_pages = Math.ceil(total_record / per_page);

    return {
        per_page,
        page_no,
        total_rows: total_record,
        total_pages,
    };
};

const GetCountForWoundHealing = async (query: any) => {
    const normalizedQuery = normalizeQuery(query);
    return await WoundHealing.countDocuments(normalizedQuery);
};

const UpsertWoundHealing = async (query: any, data: any) => {
    const normalizedQuery = normalizeQuery(query);
    const existing = await WoundHealing.findOne(normalizedQuery);
    if (!existing && data.id == null) {
        const latestDoc: any = await WoundHealing.findOne({}, {}, { sort: { id: -1 } });
        data.id = latestDoc?.id ? latestDoc.id + 1 : 1;
    }
    return await WoundHealing.findOneAndUpdate(normalizedQuery, data, {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
    });
};

export {
    buildWoundHealingAggregationPipeline,
    CreateWoundHealing,
    UpdateWoundHealing,
    DeleteWoundHealing,
    GetWoundHealing,
    ListWoundHealing,
    UpsertWoundHealing,
    GetPaginationForWoundHealing,
    GetCountForWoundHealing,
};
