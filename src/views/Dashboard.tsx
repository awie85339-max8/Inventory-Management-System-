import React from 'react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, query, onSnapshot, where, getDocs, Timestamp } from 'firebase/firestore';
import { 
  TrendingUp, 
  AlertCircle, 
  Calendar, 
  Package, 
  ArrowUpRight, 
  ArrowDownRight,
  Clock
} from 'lucide-react';
import { motion } from 'motion/react';

export default function Dashboard() {
  const [stats, setStats] = React.useState({
    totalProducts: 0,
    lowStock: 0,
    nearExpiry: 0,
    todaySales: 0
  });
  const [recentSales, setRecentSales] = React.useState<any[]>([]);
  const [expiryAlerts, setExpiryAlerts] = React.useState<any[]>([]);

  React.useEffect(() => {
    const productsQuery = query(collection(db, 'products'));
    const batchesQuery = query(collection(db, 'batches'));
    const salesQuery = query(collection(db, 'sales'));

    const unsubscribeProducts = onSnapshot(productsQuery, (snapshot) => {
      setStats(prev => ({ ...prev, totalProducts: snapshot.size }));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'products'));

    const unsubscribeBatches = onSnapshot(batchesQuery, (snapshot) => {
      const batches = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      // Low Stock: Quantity < 10 (or reorder level)
      // Near Expiry: Expiry within 6 months
      const sixMonthsFromNow = new Date();
      sixMonthsFromNow.setMonth(sixMonthsFromNow.getMonth() + 6);
      
      const lowStockCount = batches.filter((b: any) => b.quantity < 20).length;
      const nearExpiryBatches = batches.filter((b: any) => {
        const expiry = b.expiryDate instanceof Timestamp ? b.expiryDate.toDate() : new Date(b.expiryDate);
        return expiry <= sixMonthsFromNow && expiry > new Date();
      });

      setStats(prev => ({ 
        ...prev, 
        lowStock: lowStockCount,
        nearExpiry: nearExpiryBatches.length 
      }));
      setExpiryAlerts(nearExpiryBatches.slice(0, 5));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'batches'));

    const unsubscribeSales = onSnapshot(salesQuery, (snapshot) => {
      const sales = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const todaySalesTotal = sales
        .filter((s: any) => {
          const ts = s.timestamp instanceof Timestamp ? s.timestamp.toDate() : new Date(s.timestamp);
          return ts >= today;
        })
        .reduce((sum: number, s: any) => sum + s.finalAmount, 0);

      setStats(prev => ({ ...prev, todaySales: todaySalesTotal }));
      setRecentSales(sales.sort((a: any, b: any) => b.timestamp - a.timestamp).slice(0, 5));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'sales'));

    return () => {
      unsubscribeProducts();
      unsubscribeBatches();
      unsubscribeSales();
    };
  }, []);

  const cards = [
    { title: 'Total Products', value: stats.totalProducts, icon: Package, color: 'bg-blue-500' },
    { title: "Today's Sales", value: `Rs. ${stats.todaySales.toLocaleString()}`, icon: TrendingUp, color: 'bg-emerald-500' },
    { title: 'Low Stock Items', value: stats.lowStock, icon: AlertCircle, color: 'bg-orange-500' },
    { title: 'Near Expiry', value: stats.nearExpiry, icon: Calendar, color: 'bg-red-500' },
  ];

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card, idx) => (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center space-x-4"
          >
            <div className={`${card.color} p-3 rounded-xl text-white shadow-lg shadow-${card.color.split('-')[1]}-200`}>
              <card.icon size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">{card.title}</p>
              <p className="text-2xl font-bold text-slate-800">{card.value}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Sales */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden"
        >
          <div className="p-6 border-b border-slate-100 flex justify-between items-center">
            <h2 className="text-lg font-bold text-slate-800 flex items-center">
              <Clock className="mr-2 text-emerald-600" size={20} />
              Recent Sales
            </h2>
            <button className="text-emerald-600 text-sm font-bold hover:underline">View All</button>
          </div>
          <div className="divide-y divide-slate-100">
            {recentSales.length > 0 ? recentSales.map((sale) => (
              <div key={sale.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600">
                    <ShoppingCartIcon size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">Sale #{sale.id.slice(-6)}</p>
                    <p className="text-xs text-slate-500">
                      {sale.timestamp instanceof Timestamp ? sale.timestamp.toDate().toLocaleTimeString() : new Date(sale.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-emerald-600">Rs. {sale.finalAmount.toLocaleString()}</p>
                  <p className="text-xs text-slate-400">{sale.items.length} items</p>
                </div>
              </div>
            )) : (
              <div className="p-8 text-center text-slate-400 italic">No sales recorded today.</div>
            )}
          </div>
        </motion.div>

        {/* Expiry Alerts */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden"
        >
          <div className="p-6 border-b border-slate-100 flex justify-between items-center">
            <h2 className="text-lg font-bold text-slate-800 flex items-center">
              <AlertCircle className="mr-2 text-red-600" size={20} />
              Expiry Alerts (Next 6 Months)
            </h2>
            <button className="text-red-600 text-sm font-bold hover:underline">View All</button>
          </div>
          <div className="divide-y divide-slate-100">
            {expiryAlerts.length > 0 ? expiryAlerts.map((batch) => (
              <div key={batch.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center text-red-600">
                    <Calendar size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">Batch: {batch.batchNumber}</p>
                    <p className="text-xs text-slate-500">Product ID: {batch.productId}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-red-600">
                    {batch.expiryDate instanceof Timestamp ? batch.expiryDate.toDate().toLocaleDateString() : new Date(batch.expiryDate).toLocaleDateString()}
                  </p>
                  <p className="text-xs text-slate-400">{batch.quantity} units left</p>
                </div>
              </div>
            )) : (
              <div className="p-8 text-center text-slate-400 italic">No near-expiry items found.</div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function ShoppingCartIcon({ size, className }: { size: number, className?: string }) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <circle cx="8" cy="21" r="1" />
      <circle cx="19" cy="21" r="1" />
      <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
    </svg>
  );
}
