//@ts-nocheck
import mongoose from "mongoose";
import mongoosePaginate from "mongoose-paginate-v2";

const replicatesSchema = new mongoose.Schema(
  {
    target_images: { type: Number, default: 1 },
    loading_control_images: { type: Number, default: 1 },
    error_bars: { type: mongoose.Schema.Types.Mixed, default: null }
  },
  { _id: false, strict: false }
);

const growthFactorQuantificationSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true },
    project_id: { type: Number },
    category: { type: String, default: "VEGF" },
    calculation_method: { type: String },
    target_name: { type: String, default: "VEGF" },
    number_of_lanes: { type: Number },
    lane_names: [{ type: String }],
    selected_lanes: [{ type: mongoose.Schema.Types.Mixed }],
    replicates: replicatesSchema,
    intensity_unit: { type: String },
    results: { type: mongoose.Schema.Types.Mixed, default: {} },
    images: { type: mongoose.Schema.Types.Mixed, default: {} },
    input_images: { type: mongoose.Schema.Types.Mixed, default: {} },
    lane_detection_note: { type: String },
    warnings: [{ type: mongoose.Schema.Types.Mixed }],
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

growthFactorQuantificationSchema.index({ id: 1, createdAt: -1, category: 1, project_id: 1 });
growthFactorQuantificationSchema.plugin(mongoosePaginate);

const GrowthFactorQuantification = mongoose.model(
  'growth_factor_quantification',
  growthFactorQuantificationSchema,
  'growth_factor_quantifications'
);

export { GrowthFactorQuantification };
export default GrowthFactorQuantification;

