//@ts-nocheck
import mongoose from "mongoose";
import mongoosePaginate from "mongoose-paginate-v2";

const replicateItemSchema = new mongoose.Schema(
  {
    replicate: { type: String },
    target_ct: { type: mongoose.Schema.Types.Mixed },
    positive_control_ct: { type: mongoose.Schema.Types.Mixed },
    negative_control_ct: { type: mongoose.Schema.Types.Mixed },
    result: { type: String }
  },
  { _id: false, strict: false }
);

const mycoplasmaTestingSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true },
    project_id: { type: Number },
    category: { type: String, default: "safety_assessment" },
    sample_id: { type: String },
    result: { type: String },
    replicates: [replicateItemSchema],
    internal_control_ct: { type: mongoose.Schema.Types.Mixed, default: null },
    extraction_blank: { type: String },
    warnings: [{ type: mongoose.Schema.Types.Mixed }],
    status: { type: String, default: "completed" },
    is_active: { type: Boolean, default: true },
    created_by_id: { type: Number },
    updated_by_id: { type: Number }
  },
  { timestamps: true }
);

mycoplasmaTestingSchema.pre("save", async function () {
  if (this.isNew && this.id == null) {
    const latestDocument: any = await (this.constructor as any).findOne({}, {}, { sort: { id: -1 } });
    this.id = latestDocument ? latestDocument.id + 1 : 1;
  }
});

mycoplasmaTestingSchema.index({ id: 1, createdAt: -1, project_id: 1, category: 1 });
mycoplasmaTestingSchema.plugin(mongoosePaginate);

const MycoplasmaTesting = mongoose.model(
  'mycoplasma_testing',
  mycoplasmaTestingSchema,
  'mycoplasma_testings'
);

export { MycoplasmaTesting };
export default MycoplasmaTesting;


