import { useEffect, useState } from "react";
import type { BcpEdition } from "../../../context/EditionContext";
import type { CalendarDate } from "../../../lib/calendar/types";
import {
  type Bcp1662ComposedOffice,
  composeBcp1662Litany,
  composeBcp1662OfficeForDate,
} from "../../../lib/content/bcp1662";
import {
  type Bcp1662ieComposedOffice,
  composeBcp1662ieOfficeForDate,
} from "../../../lib/content/bcp1662ie";
import { composeBcp1928OfficeForDate } from "../../../lib/content/bcp1928";
import {
  type Bcp1962ComposedOffice,
  composeBcp1962OfficeForDate,
} from "../../../lib/content/bcp1962";
import type { LordsPrayerStyle } from "../../../lib/content/lordPrayer";
import type { EditionOfficeDocument } from "../../../lib/content/officeDocument";
import type { TabId } from "../model/officeTabUtils";

export function useTraditionOfficeDocs({
  edition,
  page,
  tab,
  date,
  lectionaryEdition,
  lordsPrayerStyle,
}: {
  edition: BcpEdition;
  page: string;
  tab: TabId;
  date: CalendarDate;
  lectionaryEdition?: BcpEdition;
  lordsPrayerStyle?: LordsPrayerStyle;
}) {
  const [bcp1662TodayDoc, setBcp1662TodayDoc] =
    useState<Bcp1662ComposedOffice | null>(null);
  const [bcp1662TodayLoading, setBcp1662TodayLoading] = useState(false);
  const [bcp1662ieTodayDoc, setBcp1662ieTodayDoc] =
    useState<Bcp1662ieComposedOffice | null>(null);
  const [bcp1662ieTodayLoading, setBcp1662ieTodayLoading] = useState(false);
  const [bcp1962TodayDoc, setBcp1962TodayDoc] =
    useState<Bcp1962ComposedOffice | null>(null);
  const [bcp1962TodayLoading, setBcp1962TodayLoading] = useState(false);

  const [bcp1928TodayDoc, setBcp1928TodayDoc] =
    useState<EditionOfficeDocument | null>(null);
  const [bcp1928TodayLoading, setBcp1928TodayLoading] = useState(false);

  useEffect(() => {
    if (edition !== "1662" || page !== "today") return;
    if (tab === "litany") {
      setBcp1662TodayDoc(composeBcp1662Litany(date, { lordsPrayerStyle }));
      setBcp1662TodayLoading(false);
      return;
    }
    if (tab !== "morning" && tab !== "evening") {
      setBcp1662TodayDoc(null);
      setBcp1662TodayLoading(false);
      return;
    }
    let cancelled = false;
    setBcp1662TodayLoading(true);
    void composeBcp1662OfficeForDate(
      date,
      tab,
      undefined,
      lectionaryEdition,
      lordsPrayerStyle,
    )
      .then((doc) => {
        if (!cancelled) setBcp1662TodayDoc(doc);
      })
      .catch(() => {
        if (!cancelled) setBcp1662TodayDoc(null);
      })
      .finally(() => {
        if (!cancelled) setBcp1662TodayLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [edition, page, tab, date, lectionaryEdition, lordsPrayerStyle]);

  useEffect(() => {
    if (edition !== "1662ie" || page !== "today") return;
    if (tab !== "morning" && tab !== "evening") {
      setBcp1662ieTodayDoc(null);
      setBcp1662ieTodayLoading(false);
      return;
    }
    let cancelled = false;
    setBcp1662ieTodayLoading(true);
    void composeBcp1662ieOfficeForDate(
      date,
      tab,
      undefined,
      lectionaryEdition,
      lordsPrayerStyle,
    )
      .then((doc) => {
        if (!cancelled) setBcp1662ieTodayDoc(doc);
      })
      .catch(() => {
        if (!cancelled) setBcp1662ieTodayDoc(null);
      })
      .finally(() => {
        if (!cancelled) setBcp1662ieTodayLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [edition, page, tab, date, lectionaryEdition, lordsPrayerStyle]);

  useEffect(() => {
    if (edition !== "1962" || page !== "today") return;
    if (tab !== "morning" && tab !== "evening") {
      setBcp1962TodayDoc(null);
      setBcp1962TodayLoading(false);
      return;
    }
    let cancelled = false;
    setBcp1962TodayDoc(null);
    setBcp1962TodayLoading(true);
    void composeBcp1962OfficeForDate(
      date,
      tab,
      undefined,
      lectionaryEdition,
      lordsPrayerStyle,
    )
      .then((doc) => {
        if (!cancelled) setBcp1962TodayDoc(doc);
      })
      .catch(() => {
        if (!cancelled) setBcp1962TodayDoc(null);
      })
      .finally(() => {
        if (!cancelled) setBcp1962TodayLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [edition, page, tab, date, lectionaryEdition, lordsPrayerStyle]);

  useEffect(() => {
    if (edition !== "1928" || page !== "today") return;
    if (tab !== "morning" && tab !== "evening") {
      setBcp1928TodayDoc(null);
      setBcp1928TodayLoading(false);
      return;
    }
    let cancelled = false;
    setBcp1928TodayDoc(null);
    setBcp1928TodayLoading(true);
    // 1928 original lectionary is vendored but provisional (incomplete/rubric gaps); wire 1945 only for now
    void composeBcp1928OfficeForDate(date, tab, "1945", lordsPrayerStyle)
      .then((doc) => {
        if (!cancelled) setBcp1928TodayDoc(doc);
      })
      .catch(() => {
        if (!cancelled) setBcp1928TodayDoc(null);
      })
      .finally(() => {
        if (!cancelled) setBcp1928TodayLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [edition, page, tab, date, lordsPrayerStyle]);

  return {
    bcp1662TodayDoc,
    bcp1662TodayLoading,
    bcp1662ieTodayDoc,
    bcp1662ieTodayLoading,
    bcp1962TodayDoc,
    bcp1962TodayLoading,
    bcp1928TodayDoc,
    bcp1928TodayLoading,
  };
}
