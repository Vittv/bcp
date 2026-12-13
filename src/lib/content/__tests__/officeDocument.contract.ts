/**
 * compile-time contract: every edition's render nodes must stay assignable to
 * the shared office document vocabulary. This file has no runtime tests; it is
 * checked by `tsc --noEmit`.
 */
import type { ComposedNode } from "../../office/types";
import type { Bcp1662OfficeNode } from "../bcp1662/types";
import type { Bcp1962OfficeNode } from "../bcp1962/types";
import type { OfficeDocumentNode } from "../officeDocument";

type Assignable<U, T extends U> = T;

export type Bcp1662NodeIsShared = Assignable<
  OfficeDocumentNode,
  Bcp1662OfficeNode
>;
export type Bcp1962NodeIsShared = Assignable<
  OfficeDocumentNode,
  Bcp1962OfficeNode
>;
export type Composed1979NodeIsShared = Assignable<
  OfficeDocumentNode,
  ComposedNode
>;
