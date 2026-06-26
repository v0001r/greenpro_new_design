import { useMemo, useState } from "react";
import { CategoryStatusSwitch } from "@/components/admin/category-status-switch";
import {
  PortalPage,
  PortalDataCard,
  PortalToolbar,
  ACTIVE_STATUS_OPTIONS,
  GALLERY_TYPE_OPTIONS,
  SUBSCRIBER_TOPIC_OPTIONS,
  PortalTableWrap,
  PortalTableHead,
  PortalTableTh,
  PortalTableRow,
  PortalTableIndexCell,
  PortalTableFooter,
  PortalRowActions,
  PortalActionCell,
  PortalStatusCell,
} from "@/components/portal";
import { useListFilters, matchesActiveFilter } from "@/hooks/use-list-filters";

const summits = [
  { id: 1, name: "GreenPro Summit 2026", year: "2026", date: "01-06-2026", location: "Mind Space and Hyderabad", status: true },
];

export const AdminSummit = () => {
  const [search, setSearch] = useState("");
  const { filters, setFilter, clearFilters, activeFilterCount } = useListFilters({
    status: "all",
  });
  const filtered = useMemo(
    () =>
      summits.filter(
        (s) =>
          s.name.toLowerCase().includes(search.toLowerCase()) &&
          matchesActiveFilter(s.status, filters.status)
      ),
    [search, filters.status]
  );

  return (
    <PortalPage>
      <PortalDataCard>
        <PortalToolbar
          title="Summit"
          subtitle="Manage GreenPro summit listings"
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search summits..."
          activeFilterCount={activeFilterCount}
          onClearFilters={clearFilters}
          filterFields={[
                {
                  id: "status",
                  label: "Status",
                  value: filters.status,
                  onChange: (v) => setFilter("status", v),
                  options: ACTIVE_STATUS_OPTIONS,
                },
              ]}
          addLabel="Add Summit"
          onAdd={() => {}}
        />
        <PortalTableWrap minWidth="900px">
          <PortalTableHead>
            {["#", "Summit Name", "Year", "Date", "Location", "Status", "Actions"].map((h) => (
              <PortalTableTh key={h} align={h === "Status" || h === "Actions" ? "center" : "left"}>
                {h}
              </PortalTableTh>
            ))}
          </PortalTableHead>
          <tbody>
            {filtered.map((s, i) => (
              <PortalTableRow key={s.id}>
                <PortalTableIndexCell index={i} />
                <td className="font-semibold text-[#1C1C1E]">{s.name}</td>
                <td className="text-[#8E8E93]">{s.year}</td>
                <td className="text-[#8E8E93]">{s.date}</td>
                <td className="text-[#8E8E93]">{s.location}</td>
                <PortalStatusCell>
                  <CategoryStatusSwitch checked={s.status} onCheckedChange={() => {}} />
                </PortalStatusCell>
                <PortalActionCell>
                  <PortalRowActions showEdit={false} showDelete={false} />
                </PortalActionCell>
              </PortalTableRow>
            ))}
          </tbody>
        </PortalTableWrap>
        <PortalTableFooter summary={`Showing ${filtered.length} of ${summits.length} entries`} />
      </PortalDataCard>
    </PortalPage>
  );
};

const subscribers = [
  { id: 1, email: "christiana.littel@gmail.com", subscribedFor: "Green Products, Events", createdDate: "04-06-2026" },
  { id: 2, email: "mohammad.bernier@gmail.com", subscribedFor: "Green Products", createdDate: "03-06-2026" },
  { id: 3, email: "jeffry.ondricka@hotmail.com", subscribedFor: "Events, Articles", createdDate: "02-06-2026" },
  { id: 4, email: "sarah.green@example.com", subscribedFor: "Green Products, Summit", createdDate: "01-06-2026" },
];

export const AdminSubscribers = () => {
  const [search, setSearch] = useState("");
  const { filters, setFilter, clearFilters, activeFilterCount } = useListFilters({
    topic: "all",
  });
  const filtered = useMemo(
    () =>
      subscribers.filter(
        (s) =>
          (s.email.toLowerCase().includes(search.toLowerCase()) ||
            s.subscribedFor.toLowerCase().includes(search.toLowerCase())) &&
          (filters.topic === "all" || s.subscribedFor.includes(filters.topic))
      ),
    [search, filters.topic]
  );

  return (
    <PortalPage>
      <PortalDataCard>
        <PortalToolbar
          title="Subscribers List"
          subtitle="Newsletter and subscription management"
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by email, subscribed for, date"
          activeFilterCount={activeFilterCount}
          onClearFilters={clearFilters}
          filterFields={[
                {
                  id: "topic",
                  label: "Subscription topic",
                  value: filters.topic,
                  onChange: (v) => setFilter("topic", v),
                  options: SUBSCRIBER_TOPIC_OPTIONS,
                },
              ]}
        />
        <PortalTableWrap minWidth="800px">
          <PortalTableHead>
            {["#", "Email", "Subscribed For", "Created Date"].map((h) => (
              <PortalTableTh key={h}>{h}</PortalTableTh>
            ))}
          </PortalTableHead>
          <tbody>
            {filtered.map((s, i) => (
              <PortalTableRow key={s.id}>
                <PortalTableIndexCell index={i} />
                <td className="text-[#1C1C1E]">{s.email}</td>
                <td className="text-[#8E8E93]">{s.subscribedFor}</td>
                <td className="text-[#8E8E93] whitespace-nowrap">{s.createdDate}</td>
              </PortalTableRow>
            ))}
          </tbody>
        </PortalTableWrap>
        <PortalTableFooter summary={`Showing ${filtered.length} of ${subscribers.length} entries`} />
      </PortalDataCard>
    </PortalPage>
  );
};

const articles = [
  { id: 1, title: "Green Building Trends 2026", description: "Overview of sustainable construction practices...", date: "02-05-2026", status: true },
  { id: 2, title: "CII GreenPro Summit Highlights", description: "Key takeaways from the latest summit edition...", date: "28-04-2026", status: true },
  { id: 3, title: "EcoLabel Certification Guide", description: "Step-by-step guide for manufacturers...", date: "15-04-2026", status: false },
];

export const AdminArticles = () => {
  const [search, setSearch] = useState("");
  const { filters, setFilter, clearFilters, activeFilterCount } = useListFilters({
    status: "all",
  });
  const filtered = useMemo(
    () =>
      articles.filter(
        (a) =>
          a.title.toLowerCase().includes(search.toLowerCase()) &&
          matchesActiveFilter(a.status, filters.status)
      ),
    [search, filters.status]
  );

  return (
    <PortalPage>
      <PortalDataCard>
        <PortalToolbar
          title="Articles"
          subtitle="Manage news and resource articles"
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search articles..."
          activeFilterCount={activeFilterCount}
          onClearFilters={clearFilters}
          filterFields={[
                {
                  id: "status",
                  label: "Status",
                  value: filters.status,
                  onChange: (v) => setFilter("status", v),
                  options: ACTIVE_STATUS_OPTIONS,
                },
              ]}
          addLabel="Add Article"
          onAdd={() => {}}
        />
        <PortalTableWrap minWidth="900px">
          <PortalTableHead>
            {["#", "Title", "Description", "Date", "Status", "Actions"].map((h) => (
              <PortalTableTh key={h} align={h === "Status" || h === "Actions" ? "center" : "left"}>
                {h}
              </PortalTableTh>
            ))}
          </PortalTableHead>
          <tbody>
            {filtered.map((a, i) => (
              <PortalTableRow key={a.id}>
                <PortalTableIndexCell index={i} />
                <td className="font-semibold text-[#1C1C1E]">{a.title}</td>
                <td className="max-w-xs text-[#8E8E93] line-clamp-2">
                  {a.description}{" "}
                  <button type="button" className="text-[#15803D] font-medium hover:underline">
                    Read more
                  </button>
                </td>
                <td className="text-[#8E8E93] whitespace-nowrap">{a.date}</td>
                <PortalStatusCell>
                  <CategoryStatusSwitch checked={a.status} onCheckedChange={() => {}} />
                </PortalStatusCell>
                <PortalActionCell>
                  <PortalRowActions />
                </PortalActionCell>
              </PortalTableRow>
            ))}
          </tbody>
        </PortalTableWrap>
        <PortalTableFooter summary={`Showing ${filtered.length} of ${articles.length} entries`} />
      </PortalDataCard>
    </PortalPage>
  );
};

const galleries = [
  { id: 1, title: "Test dev", type: "Summits", date: "04-06-2026", status: true },
  { id: 2, title: "Site audit Mumbai", type: "Site Audits", date: "03-06-2026", status: true },
  { id: 3, title: "Workshop 2025", type: "Workshops", date: "01-06-2026", status: true },
  { id: 4, title: "Awards ceremony", type: "Awards", date: "28-05-2026", status: false },
];

export const AdminGallery = () => {
  const [search, setSearch] = useState("");
  const { filters, setFilter, clearFilters, activeFilterCount } = useListFilters({
    status: "all",
    type: "all",
  });
  const filtered = useMemo(
    () =>
      galleries.filter(
        (g) =>
          g.title.toLowerCase().includes(search.toLowerCase()) &&
          matchesActiveFilter(g.status, filters.status) &&
          (filters.type === "all" || g.type === filters.type)
      ),
    [search, filters.status, filters.type]
  );

  return (
    <PortalPage>
      <PortalDataCard>
        <PortalToolbar
          title="Gallery"
          subtitle="Manage photo galleries by type"
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by title..."
          activeFilterCount={activeFilterCount}
          onClearFilters={clearFilters}
          filterFields={[
                {
                  id: "status",
                  label: "Status",
                  value: filters.status,
                  onChange: (v) => setFilter("status", v),
                  options: ACTIVE_STATUS_OPTIONS,
                },
                {
                  id: "type",
                  label: "Gallery type",
                  value: filters.type,
                  onChange: (v) => setFilter("type", v),
                  options: GALLERY_TYPE_OPTIONS,
                },
              ]}
          addLabel="Add Gallery"
          onAdd={() => {}}
        />
        <PortalTableWrap minWidth="800px">
          <PortalTableHead>
            {["#", "Title", "Gallery Type", "Date", "Status", "Actions"].map((h) => (
              <PortalTableTh key={h} align={h === "Status" || h === "Actions" ? "center" : "left"}>
                {h}
              </PortalTableTh>
            ))}
          </PortalTableHead>
          <tbody>
            {filtered.map((g, i) => (
              <PortalTableRow key={g.id}>
                <PortalTableIndexCell index={i} />
                <td className="font-semibold text-[#1C1C1E]">{g.title}</td>
                <td className="text-[#8E8E93]">{g.type}</td>
                <td className="text-[#8E8E93] whitespace-nowrap">{g.date}</td>
                <PortalStatusCell>
                  <CategoryStatusSwitch checked={g.status} onCheckedChange={() => {}} />
                </PortalStatusCell>
                <PortalActionCell>
                  <PortalRowActions />
                </PortalActionCell>
              </PortalTableRow>
            ))}
          </tbody>
        </PortalTableWrap>
        <PortalTableFooter summary={`Showing ${filtered.length} of ${galleries.length} entries`} />
      </PortalDataCard>
    </PortalPage>
  );
};
