//@ts-nocheck
import mongoose from "mongoose";
import mongoosePaginate from "mongoose-paginate-v2";

const blankResistanceSchema = new mongoose.Schema(
  {
    values: [{ type: Number }],
    mean: { type: Number }
  },
  { _id: false }
);

const barrierResultItemSchema = new mongoose.Schema(
  {
    sample_name: { type: String },
    type: { type: String },
    avg: { type: Number },
    std: { type: Number },
    sem: { type: Number },
    n: { type: Number }
  },
  { _id: false }
);

const barrierIntegritySchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true },
    project_id: { type: Number },
    category: { type: String, default: "efficacy_assessment" },
    input_payload: { type: mongoose.Schema.Types.Mixed, default: {} },
    calculation_method: { type: String, default: "TEER = (R_sample - R_blank) x membrane_area" },
    membrane_area: { type: Number },
    blank_resistance: blankResistanceSchema,
    groups: [{ type: String }],
    group_types: { type: mongoose.Schema.Types.Mixed, default: {} },
    raw_resistance: { type: mongoose.Schema.Types.Mixed, default: {} },
    sample_minus_blank: { type: mongoose.Schema.Types.Mixed, default: {} },
    teer_values: { type: mongoose.Schema.Types.Mixed, default: {} },
    results: [barrierResultItemSchema],
    graphs: { type: mongoose.Schema.Types.Mixed, default: {} },
    status: { type: String, default: "completed" },
    is_active: { type: Boolean, default: true },
    created_by_id: { type: Number },
    updated_by_id: { type: Number }
  },
  { timestamps: true }
);

barrierIntegritySchema.pre("save", async function () {
  if (this.isNew && this.id == null) {
    const latestDocument: any = await (this.constructor as any).findOne({}, {}, { sort: { id: -1 } });
    this.id = latestDocument ? latestDocument.id + 1 : 1;
  }
});

barrierIntegritySchema.index({ id: 1, createdAt: -1, project_id: 1, category: 1 });
barrierIntegritySchema.plugin(mongoosePaginate);

const BarrierIntegrity = mongoose.model(
  'barrier_integrity',
  barrierIntegritySchema,
  'barrier_integrities'
);

export { BarrierIntegrity };
export default BarrierIntegrity;
