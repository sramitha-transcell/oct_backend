//@ts-nocheck
import mongoose from "mongoose";
import mongoosePaginate from "mongoose-paginate-v2";

const hypersensitivitySchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true },
    project_id: { type: Number },
    category: { type: String, default: "hypersensitivity" },
    drug_name: { type: String },
    batch_no: { type: String },
    analysis_types: [{ type: String }],
    input_images_received: { type: Number, default: 0 },
    results: { type: mongoose.Schema.Types.Mixed, default: {} },
    errors: { type: mongoose.Schema.Types.Mixed, default: null },
    graphs: { type: mongoose.Schema.Types.Mixed, default: {} },
    cd25_file: { type: String },
    ifngamma_file: { type: String },
    status: { type: String, default: "completed" },
    is_active: { type: Boolean, default: true },
    created_by_id: { type: Number },
    updated_by_id: { type: Number }
  },
  { timestamps: true }
);

hypersensitivitySchema.pre("save", async function () {
  if (this.isNew && this.id == null) {
    const latestDocument: any = await (this.constructor as any).findOne({}, {}, { sort: { id: -1 } });
    this.id = latestDocument ? latestDocument.id + 1 : 1;
  }
});

hypersensitivitySchema.index({ id: 1, createdAt: -1, project_id: 1, category: 1 });
hypersensitivitySchema.plugin(mongoosePaginate);

const Hypersensitivity = mongoose.model(
  'hypersensitivity',
  hypersensitivitySchema,
  'hypersensitivities'
);

export { Hypersensitivity };
export default Hypersensitivity;
