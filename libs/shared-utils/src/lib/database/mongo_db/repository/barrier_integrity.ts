import mongoose from 'mongoose';
import { BarrierIntegrity } from '../models/barrier_integrity';
import { Project } from '../models/project';

const buildBarrierIntegrityAggregationPipeline = (
    query: any,
    sort: any,
    skip?: number,
    limit?: number
) => {
    const projectCollection = Project.collection.collectionName;

    const normalizedQuery = { ...query };
    if (normalizedQuery.id !== undefined && !isNaN(Number(normalizedQuery.id))) {
        normalizedQuery.id = Number(normalizedQuery.id);
    }
    if (normalizedQuery.project_id !== undefined && !isNaN(Number(normalizedQuery.project_id))) {
        normalizedQuery.project_id = Number(normalizedQuery.project_id);
    }
    if (Array.isArray(normalizedQuery.$or)) {
        normalizedQuery.$or = normalizedQuery.$or.map((condition: any) => {
            const cond = { ...condition };
            if (cond.id !== undefined && !isNaN(Number(cond.id))) {
                cond.id = Number(cond.id);
            }
            if (cond.project_id !== undefined && !isNaN(Number(cond.project_id))) {
                cond.project_id = Number(cond.project_id);
            }
            return cond;
        });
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
            $project: {
                _id: 0,
                id: '$id',
                project_id: '$project_id',
                category: '$category',
                input_payload: '$input_payload',
                calculation_method: '$calculation_method',
                membrane_area: '$membrane_area',
                blank_resistance: '$blank_resistance',
                groups: '$groups',
                group_types: '$group_types',
                raw_resistance: '$raw_resistance',
                sample_minus_blank: '$sample_minus_blank',
                teer_values: '$teer_values',
                results: '$results',
                graphs: '$graphs',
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
            },
        },
    ];

    if (sort && Object.keys(sort).length > 0) {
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

const CreateBarrierIntegrity = async (data: any) => {
    return await BarrierIntegrity.create(data);
};

const UpdateBarrierIntegrity = async (query: any, data: any) => {
    return await BarrierIntegrity.findOneAndUpdate(query, data, { new: true });
};

const DeleteBarrierIntegrity = async (query: any) => {
    return await BarrierIntegrity.findOneAndDelete(query);
};

const GetBarrierIntegrity = async (query: any) => {
    const pipeline = buildBarrierIntegrityAggregationPipeline(query, { createdAt: -1 }, 0, 1);
    const results = await BarrierIntegrity.aggregate(pipeline).exec();
    return results && results.length > 0 ? results[0] : null;
};

const ListBarrierIntegrity = async (
    query: any,
    per_page: number,
    page_no: number,
    sort: any
) => {
    const normalizedQuery = { ...query };
    if (normalizedQuery.id !== undefined && !isNaN(Number(normalizedQuery.id))) {
        normalizedQuery.id = Number(normalizedQuery.id);
    }
    if (normalizedQuery.project_id !== undefined && !isNaN(Number(normalizedQuery.project_id))) {
        normalizedQuery.project_id = Number(normalizedQuery.project_id);
    }
    if (Array.isArray(normalizedQuery.$or)) {
        normalizedQuery.$or = normalizedQuery.$or.map((condition: any) => {
            const cond = { ...condition };
            if (cond.id !== undefined && !isNaN(Number(cond.id))) {
                cond.id = Number(cond.id);
            }
            if (cond.project_id !== undefined && !isNaN(Number(cond.project_id))) {
                cond.project_id = Number(cond.project_id);
            }
            return cond;
        });
    }

    const total_record = await BarrierIntegrity.countDocuments(normalizedQuery);

    if (per_page === -1) {
        const resp = await BarrierIntegrity.aggregate(
            buildBarrierIntegrityAggregationPipeline(query, sort)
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

    const resp = await BarrierIntegrity.aggregate(
        buildBarrierIntegrityAggregationPipeline(query, sort, skip_record, per_page)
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

const GetPaginationForBarrierIntegrity = async (query: any, per_page: number, page_no: number) => {
    const total_record = await BarrierIntegrity.countDocuments(query);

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

const GetCountForBarrierIntegrity = async (query: any) => {
    return await BarrierIntegrity.countDocuments(query);
};

const UpsertBarrierIntegrity = async (query: any, data: any) => {
    const normalizedQuery = { ...query };
    if (normalizedQuery.id !== undefined && !isNaN(Number(normalizedQuery.id))) {
        normalizedQuery.id = Number(normalizedQuery.id);
    }
    if (normalizedQuery.project_id !== undefined && !isNaN(Number(normalizedQuery.project_id))) {
        normalizedQuery.project_id = Number(normalizedQuery.project_id);
    }
    if (Array.isArray(normalizedQuery.$or)) {
        normalizedQuery.$or = normalizedQuery.$or.map((condition: any) => {
            const cond = { ...condition };
            if (cond.id !== undefined && !isNaN(Number(cond.id))) {
                cond.id = Number(cond.id);
            }
            if (cond.project_id !== undefined && !isNaN(Number(cond.project_id))) {
                cond.project_id = Number(cond.project_id);
            }
            return cond;
        });
    }

    const existing = await BarrierIntegrity.findOne(normalizedQuery);
    if (!existing && (data.id == null || data.id === undefined)) {
        const latestDocument: any = await BarrierIntegrity.findOne({}, {}, { sort: { id: -1 } });
        data.id = latestDocument ? latestDocument.id + 1 : 1;
    }
    return await BarrierIntegrity.findOneAndUpdate(normalizedQuery, { $set: data }, { upsert: true, new: true });
};

export {
    buildBarrierIntegrityAggregationPipeline,
    CreateBarrierIntegrity,
    UpdateBarrierIntegrity,
    DeleteBarrierIntegrity,
    GetBarrierIntegrity,
    ListBarrierIntegrity,
    UpsertBarrierIntegrity,
    GetPaginationForBarrierIntegrity,
    GetCountForBarrierIntegrity,
};
