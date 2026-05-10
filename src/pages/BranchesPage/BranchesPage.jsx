import { useEffect, useState } from "react";
import { listBranches } from "../../api/pharmacyApi";

export default function BranchesPage() {

  const [branches, setBranches] = useState([]);

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    const res = await listBranches("PHARMACY_ID");
    setBranches(res.data);
  };

  return (
    <div className="p-6">

      <h2 className="text-xl font-bold mb-6">
        Pharmacy Branches
      </h2>

      {branches.map((b) => (
        <div key={b.id}>
          {b.name}
        </div>
      ))}

    </div>
  );
}
