//@ts-nocheck
import mongoose from "mongoose";
import mongoosePaginate from "mongoose-paginate-v2";

const nociceptionAssaySchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true },
    project_id: { type: Number },
    category: { type: String, default: "mechanistic_analysis" },
    calculation_method: { type: String, default: "2^(-ΔΔCt)" },
    control_group: { type: String },
    reference_gene: { type: String },
    batches: [{ type: String }],
    skipped_sheets: [{ type: String }],
    formulas: { type: mongoose.Schema.Types.Mixed, default: {} },
    results: [{ type: mongoose.Schema.Types.Mixed }],
    graph: { type: mongoose.Schema.Types.Mixed, default: {} },
    notes: [{ type: String }],
    file: { type: mongoose.Schema.Types.Mixed, default: {} },
    status: { type: String, default: "completed" },
    is_active: { type: Boolean, default: true },
    created_by_id: { type: Number },
    updated_by_id: { type: Number }
  },
  { timestamps: true }
);

nociceptionAssaySchema.pre("save", async function () {
  if (this.isNew && this.id == null) {
    const latestDocument: any = await (this.constructor as any).findOne({}, {}, { sort: { id: -1 } });
    this.id = latestDocument ? latestDocument.id + 1 : 1;
  }
});

nociceptionAssaySchema.index({ id: 1, createdAt: -1, project_id: 1, category: 1 });
nociceptionAssaySchema.plugin(mongoosePaginate);

const NociceptionAssay = mongoose.model(
  'nociception_assay',
  nociceptionAssaySchema,
  'nociception_assays'
);

export { NociceptionAssay };
export default NociceptionAssay;
