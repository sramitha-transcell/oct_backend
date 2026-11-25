//@ts-nocheck
import mongoose from "mongoose";
import mongoosePaginate from "mongoose-paginate-v2";

const targetItemSchema = new mongoose.Schema(
  {
    target: { type: String },
    sample_ct: [{ type: mongoose.Schema.Types.Mixed }],
    positive_control_ct: [{ type: mongoose.Schema.Types.Mixed }],
    negative_control_ct: [{ type: mongoose.Schema.Types.Mixed }],
    internal_control_ct: { type: mongoose.Schema.Types.Mixed, default: null },
    replicate_results: [{ type: String }],
    target_result: { type: String }
  },
  { _id: false, strict: false }
);

const adventitiousAgentsSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true },
    project_id: { type: Number },
    category: { type: String, default: "safety_assessment" },
    sample_id: { type: String },
    sample_type: { type: String },
    extraction_method: { type: String },
    assay: { type: String, default: "qPCR" },
    cutoff: { type: mongoose.Schema.Types.Mixed, default: 35 },
    result: { type: String },
    detected_targets: [{ type: mongoose.Schema.Types.Mixed }],
    invalid_targets: [{ type: mongoose.Schema.Types.Mixed }],
    targets: [targetItemSchema],
    status: { type: String, default: "completed" },
    is_active: { type: Boolean, default: true },
    created_by_id: { type: Number },
    updated_by_id: { type: Number }
  },
  { timestamps: true }
);

adventitiousAgentsSchema.pre("save", async function () {
  if (this.isNew && this.id == null) {
    const latestDocument: any = await (this.constructor as any).findOne({}, {}, { sort: { id: -1 } });
    this.id = latestDocument ? latestDocument.id + 1 : 1;
  }
});

adventitiousAgentsSchema.index({ id: 1, createdAt: -1, project_id: 1, category: 1 });
adventitiousAgentsSchema.plugin(mongoosePaginate);

const AdventitiousAgents = mongoose.model(
  'adventitious_agents',
  adventitiousAgentsSchema,
  'adventitious_agents'
);

export { AdventitiousAgents };
export default AdventitiousAgents;


