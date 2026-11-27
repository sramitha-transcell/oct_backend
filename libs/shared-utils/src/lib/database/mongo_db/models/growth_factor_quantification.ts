//@ts-nocheck
import mongoose from "mongoose";
import mongoosePaginate from "mongoose-paginate-v2";

const replicatesSchema = new mongoose.Schema(
  {
    target_images: { type: Number, default: 1 },
    loading_control_images: { type: Number, default: 1 },
    error_bars: { type: mongoose.Schema.Types.Mixed, default: null }
  },
  { _id: false }
);

const laneResultSchema = new mongoose.Schema(
  {
    lane_no: { type: Number },
    lane_name: { type: String },
    target_intensity: { type: Number },
    loading_control_intensity: { type: Number },
    fold_change: { type: Number },
    fold_change_sd: { type: Number, default: null },
    rank: { type: Number },
    target_detected: { type: Boolean },
    loading_control_detected: { type: Boolean }
  },
  { _id: false }
);

const imageSchema = new mongoose.Schema(
  {
    mime_type: { type: String },
    source: { type: String },
    link: { type: String },
    image_base64: { type: mongoose.Schema.Types.Mixed, default: null }
  },
  { _id: false }
);

const imagesSchema = new mongoose.Schema(
  {
    fold_change: imageSchema,
    target_lane_detection: imageSchema,
    loading_control_lane_detection: imageSchema
  },
  { _id: false }
);

const inputImagesSchema = new mongoose.Schema(
  {
    target_images: [{ type: String }],
    loading_control_images: [{ type: String }]
  },
  { _id: false }
);

const growthFactorResultsSchema = new mongoose.Schema(
  {
    VEGF: [laneResultSchema],
    "TGF-β1": [laneResultSchema],
    EGF: [laneResultSchema],
    KGF: [laneResultSchema]
  },
  { _id: false }
);

const growthFactorResultSchema = new mongoose.Schema(
  {
    calculation_method: { type: String },
    target_name: { type: String },
    number_of_lanes: { type: Number },
    lane_names: [{ type: String }],
    selected_lanes: [{ type: Number }],
    replicates: replicatesSchema,
    intensity_unit: { type: String },
    results: growthFactorResultsSchema,
    images: imagesSchema,
    input_images: inputImagesSchema,
    lane_detection_note: { type: String },
    warnings: [{ type: String }]
  },
  { _id: false }
);

const growthFactorQuantificationSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true },
    project_id: { type: Number },
    VEGF: growthFactorResultSchema,
    "TGF-β1": growthFactorResultSchema,
    EGF: growthFactorResultSchema,
    KGF: growthFactorResultSchema,
    status: { type: String, default: "completed" },
    is_active: { type: Boolean, default: true },
    created_by_id: { type: Number },
    updated_by_id: { type: Number }
  },
  { timestamps: true }
);

growthFactorQuantificationSchema.pre("save", async function () {
  if (this.isNew && this.id == null) {
    const latestDocument: any = await (this.constructor as any).findOne({}, {}, { sort: { id: -1 } });
    this.id = latestDocument ? latestDocument.id + 1 : 1;
  }
});

growthFactorQuantificationSchema.index({ id: 1, createdAt: -1, project_id: 1 });
growthFactorQuantificationSchema.plugin(mongoosePaginate);

const GrowthFactorQuantification = mongoose.model(
  'growth_factor_quantification',
  growthFactorQuantificationSchema,
  'growth_factor_quantifications'
);

export { GrowthFactorQuantification };
export default GrowthFactorQuantification;

