export default function StatCard({ title, value }) {
  return (
    <div className="bg-white shadow rounded-lg p-5">
      <p className="text-gray-500 text-sm">{title}</p>

      <h3 className="text-2xl font-bold mt-2">
        {value}
      </h3>
    </div>
  );
}
