import mongoose from 'mongoose';
import { Hypersensitivity } from '../models/hypersensitivity';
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
            const normalizedCond = { ...cond };
            if (normalizedCond.id !== undefined && !isNaN(Number(normalizedCond.id))) {
                normalizedCond.id = Number(normalizedCond.id);
            }
            if (normalizedCond.project_id !== undefined && !isNaN(Number(normalizedCond.project_id))) {
                normalizedCond.project_id = Number(normalizedCond.project_id);
            }
            return normalizedCond;
        });
    }
    if (Array.isArray(normalized.$and)) {
        normalized.$and = normalized.$and.map((cond: any) => {
            const normalizedCond = { ...cond };
            if (normalizedCond.id !== undefined && !isNaN(Number(normalizedCond.id))) {
                normalizedCond.id = Number(normalizedCond.id);
            }
            if (normalizedCond.project_id !== undefined && !isNaN(Number(normalizedCond.project_id))) {
                normalizedCond.project_id = Number(normalizedCond.project_id);
            }
            return normalizedCond;
        });
    }
    return normalized;
};

const buildHypersensitivityAggregationPipeline = (
    query: any,
    sort: any,
    skip?: number,
    limit?: number
) => {
    const projectCollection = Project.collection.collectionName;
    const normalizedQuery = normalizeQuery(query);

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
                drug_name: '$drug_name',
                batch_no: '$batch_no',
                analysis_types: '$analysis_types',
                input_images_received: '$input_images_received',
                results: '$results',
                errors: '$errors',
                graphs: '$graphs',
                cd25_file: '$cd25_file',
                ifngamma_file: '$ifngamma_file',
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

    if (sort && Object.keys(sort).length) {
        pipeline.push({ $sort: sort });
    }

    if (typeof skip === 'number') {
        pipeline.push({ $skip: skip });
    }

    if (typeof limit === 'number') {
        pipeline.push({ $limit: limit });
    }

    return pipeline;
};

const CreateHypersensitivity = async (data: any) => {
    return await Hypersensitivity.create(data);
};

const UpdateHypersensitivity = async (query: any, data: any) => {
    const normalizedQuery = normalizeQuery(query);
    return await Hypersensitivity.findOneAndUpdate(normalizedQuery, data, { new: true });
};

const DeleteHypersensitivity = async (query: any) => {
    const normalizedQuery = normalizeQuery(query);
    return await Hypersensitivity.deleteOne(normalizedQuery);
};

const GetHypersensitivity = async (query: any) => {
    const data = await Hypersensitivity.aggregate(
        buildHypersensitivityAggregationPipeline(query, { createdAt: -1 }, 0, 1)
    ).exec();
    return data && data.length > 0 ? data[0] : null;
};

const ListHypersensitivity = async (query: any, per_page: number, page_no: number, sort: any) => {
    const normalizedQuery = normalizeQuery(query);

    const total_record = await Hypersensitivity.countDocuments(normalizedQuery);

    if (per_page === -1) {
        const resp = await Hypersensitivity.aggregate(
            buildHypersensitivityAggregationPipeline(query, sort)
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

    const resp = await Hypersensitivity.aggregate(
        buildHypersensitivityAggregationPipeline(query, sort, skip_record, per_page)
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

const GetPaginationForHypersensitivity = async (query: any, per_page: number, page_no: number) => {
    const normalizedQuery = normalizeQuery(query);
    const total_record = await Hypersensitivity.countDocuments(normalizedQuery);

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

const GetCountForHypersensitivity = async (query: any) => {
    const normalizedQuery = normalizeQuery(query);
    return await Hypersensitivity.countDocuments(normalizedQuery);
};

const UpsertHypersensitivity = async (query: any, data: any) => {
    const normalizedQuery = normalizeQuery(query);
    let existing = await Hypersensitivity.findOne(normalizedQuery);
    if (!existing) {
        if (data.id == null) {
            const latestDoc: any = await Hypersensitivity.findOne({}, {}, { sort: { id: -1 } });
            data.id = latestDoc?.id ? latestDoc.id + 1 : 1;
        }
    }
    return await Hypersensitivity.findOneAndUpdate(normalizedQuery, data, {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
    });
};

export {
    buildHypersensitivityAggregationPipeline,
    CreateHypersensitivity,
    UpdateHypersensitivity,
    DeleteHypersensitivity,
    GetHypersensitivity,
    ListHypersensitivity,
    UpsertHypersensitivity,
    GetPaginationForHypersensitivity,
    GetCountForHypersensitivity,
};
