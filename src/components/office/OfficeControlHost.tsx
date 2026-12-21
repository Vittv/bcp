import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useMemo,
  useSyncExternalStore,
} from "react";
import type { StyleProp, ViewStyle } from "react-native";
import { MenuAnchor } from "../dropdown";

// the office view keeps owning its pickers' state; this host only moves
// where they render. the rail reads the same elements the prose would
// have shown, so a choice never forks between the two places.

type Listener = () => void;

type Slot = Map<string, HostedControlNode>;

// one hosted picker, keyed by the instance that registered it
export type HostedControlNode = {
  id: string;
  node: ReactNode;
  /** the picker holds a value other than the printed default */
  modified?: boolean;
};

class OfficeControlStore {
  private slots = new Map<string, Slot>();
  private listeners = new Set<Listener>();
  private version = 0;

  subscribe = (listener: Listener) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getVersion = () => this.version;

  set(anchor: string, instance: string, node: ReactNode, modified = false) {
    let slot = this.slots.get(anchor);
    if (!slot) {
      slot = new Map();
      this.slots.set(anchor, slot);
    }
    const current = slot.get(instance);
    if (current && current.node === node && current.modified === modified) {
      return;
    }
    slot.set(instance, { id: instance, node, modified });
    this.emit();
  }

  remove(anchor: string, instance: string) {
    const slot = this.slots.get(anchor);
    if (!slot?.delete(instance)) return;
    if (slot.size === 0) this.slots.delete(anchor);
    this.emit();
  }

  entries(): Map<string, HostedControlNode[]> {
    return new Map(
      [...this.slots.entries()].map(([anchor, slot]) => [
        anchor,
        [...slot.values()],
      ]),
    );
  }

  private emit() {
    this.version++;
    for (const listener of this.listeners) listener();
  }
}

// the one slot that is not part of the outline: the office's reset
export const OFFICE_RESET_TOKEN = "office.reset";

const OfficeControlHostContext = createContext<OfficeControlStore | null>(null);

// screens without a rail (the Offices page on a phone, native) turn the host
// off so their pickers stay in the prose
const OfficeControlsRailContext = createContext(true);

export function OfficeControlsRailProvider({
  enabled,
  children,
}: {
  enabled: boolean;
  children: ReactNode;
}) {
  return (
    <OfficeControlsRailContext.Provider value={enabled}>
      {children}
    </OfficeControlsRailContext.Provider>
  );
}

export function OfficeControlHostProvider({
  children,
}: {
  children: ReactNode;
}) {
  const store = useMemo(() => new OfficeControlStore(), []);
  return (
    <OfficeControlHostContext.Provider value={store}>
      {children}
    </OfficeControlHostContext.Provider>
  );
}

const NOOP_SUBSCRIBE = () => () => {};
const ZERO = () => 0;

// whether a rail is hosting the office's pickers right now
export function useControlsHosted(): boolean {
  const store = useContext(OfficeControlHostContext);
  const rail = useContext(OfficeControlsRailContext);
  return store !== null && rail;
}

// every hosted picker, keyed by the anchor that names it; rerenders with
// the store
export function useHostedControls(): Map<string, HostedControlNode[]> {
  const store = useContext(OfficeControlHostContext);
  const version = useSyncExternalStore(
    store?.subscribe ?? NOOP_SUBSCRIBE,
    store?.getVersion ?? ZERO,
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: version is the store's change signal
  return useMemo(() => store?.entries() ?? new Map(), [store, version]);
}

// a picker that lives in the rail when one is available, in the prose
// otherwise. the anchor is the same name the outline uses for it.
export function OfficePicker({
  anchor,
  anchorStyle,
  modified = false,
  children,
}: {
  anchor: string;
  // prose wrapper the picker sat in; the rail needs no anchor
  anchorStyle?: StyleProp<ViewStyle>;
  // whether the picker holds a non-default value, for the rail's row mark
  modified?: boolean;
  children: ReactNode;
}) {
  const store = useContext(OfficeControlHostContext);
  const rail = useContext(OfficeControlsRailContext);
  const instance = useId();
  useEffect(() => {
    if (!store || !rail) return;
    store.set(anchor, instance, children, modified);
  });
  useEffect(() => {
    if (!store || !rail) return;
    return () => store.remove(anchor, instance);
  }, [store, rail, anchor, instance]);
  if (store && rail) return null;
  if (anchorStyle) {
    return <MenuAnchor style={anchorStyle}>{children}</MenuAnchor>;
  }
  return children;
}
