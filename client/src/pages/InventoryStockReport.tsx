import React from 'react';

export const InventoryStockReport: React.FC = () => {
  return (
    <div className="w-full">
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <iframe
          src="/vyshnavi-stock.html?hideLogo=1"
          title="Inventory Stock Report"
          className="w-full min-h-[84vh] border-0 bg-white"
        />
      </div>
    </div>
  );
};

export default InventoryStockReport;
