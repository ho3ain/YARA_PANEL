import StatCard from "../../components/dashboard/StatCard";

export default function PharmacistDashboard() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">

      <StatCard
        title="Total Prescriptions"
        value="120"
      />

      <StatCard
        title="Pending Refills"
        value="18"
      />

      <StatCard
        title="Approved"
        value="72"
      />

      <StatCard
        title="Rejected"
        value="5"
      />

    </div>
  );
}
