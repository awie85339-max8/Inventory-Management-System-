import React from 'react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, onSnapshot, query, Timestamp } from 'firebase/firestore';
import { 
  BarChart3, 
  TrendingUp, 
  TrendingDown, 
  Calendar, 
  Package, 
  Download,
  Filter,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { motion } from 'motion/react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  LineChart, 
  Line,
  Cell,
  PieChart,
  Pie
} from 'recharts';

export default function Reports() {
  const [sales, setSales] = React.useState<any[]>([]);
  const [products, setProducts] = React.useState<any[]>([]);
  const [batches, setBatches] = React.useState<any[]>([]);

  React.useEffect(() => {
    const unsubscribeSales = onSnapshot(query(collection(db, 'sales')), (snapshot) => {
      setSales(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'sales'));

    const unsubscribeProducts = onSnapshot(query(collection(db, 'products')), (snapshot) => {
      setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'products'));

    const unsubscribeBatches = onSnapshot(query(collection(db, 'batches')), (snapshot) => {
      setBatches(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'batches'));

    return () => {
      unsubscribeSales();
      unsubscribeProducts();
      unsubscribeBatches();
    };
  }, []);

  // Process Sales Data for Chart
  const salesByDay = React.useMemo(() => {
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i);
      return d.toISOString().split('T')[0];
    }).reverse();

    return last7Days.map(date => {
      const daySales = sales.filter(s => {
        const ts = s.timestamp instanceof Timestamp ? s.timestamp.toDate() : new Date(s.timestamp);
        return ts.toISOString().split('T')[0] === date;
      });
      return {
        date: new Date(date).toLocaleDateString('en-US', { weekday: 'short' }),
        amount: daySales.reduce((sum, s) => sum + s.finalAmount, 0)
      };
    });
  }, [sales]);

  // Fast Moving Items
  const fastMoving = React.useMemo(() => {
    const counts: Record<string, number> = {};
    sales.forEach(sale => {
      sale.items.forEach((item: any) => {
        counts[item.productId] = (counts[item.productId] || 0) + item.quantity;
      });
    });

    return Object.entries(counts)
      .map(([id, count]) => ({
        name: products.find(p => p.id === id)?.name || 'Unknown',
        count
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [sales, products]);

  const totalRevenue = sales.reduce((sum, s) => sum + s.finalAmount, 0);
  const totalProfit = sales.reduce((sum, s) => {
    const saleProfit = s.items.reduce((pSum: number, item: any) => {
      const batch = batches.find(b => b.id === item.batchId);
      if (batch) {
        return pSum + (item.quantity * (batch.sellingPrice - batch.purchasePrice));
      }
      return pSum;
    }, 0);
    return sum + saleProfit;
  }, 0);

  return (
    <div className="space-y-8">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200"
        >
          <div className="flex justify-between items-start mb-4">
            <div className="bg-emerald-100 p-3 rounded-xl text-emerald-600">
              <TrendingUp size={24} />
            </div>
            <span className="text-emerald-600 bg-emerald-50 text-xs font-bold px-2 py-1 rounded-full flex items-center">
              <ArrowUpRight size={14} className="mr-1" />
              +12.5%
            </span>
          </div>
          <p className="text-sm font-medium text-slate-500">Total Revenue</p>
          <p className="text-2xl font-bold text-slate-800">Rs. {totalRevenue.toLocaleString()}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200"
        >
          <div className="flex justify-between items-start mb-4">
            <div className="bg-blue-100 p-3 rounded-xl text-blue-600">
              <BarChart3 size={24} />
            </div>
            <span className="text-blue-600 bg-blue-50 text-xs font-bold px-2 py-1 rounded-full flex items-center">
              <ArrowUpRight size={14} className="mr-1" />
              +8.2%
            </span>
          </div>
          <p className="text-sm font-medium text-slate-500">Net Profit</p>
          <p className="text-2xl font-bold text-slate-800">Rs. {totalProfit.toLocaleString()}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200"
        >
          <div className="flex justify-between items-start mb-4">
            <div className="bg-purple-100 p-3 rounded-xl text-purple-600">
              <Package size={24} />
            </div>
            <span className="text-red-600 bg-red-50 text-xs font-bold px-2 py-1 rounded-full flex items-center">
              <ArrowDownRight size={14} className="mr-1" />
              -2.4%
            </span>
          </div>
          <p className="text-sm font-medium text-slate-500">Stock Turnover</p>
          <p className="text-2xl font-bold text-slate-800">4.2x</p>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Sales Trend Chart */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200"
        >
          <div className="flex justify-between items-center mb-8">
            <h3 className="text-lg font-bold text-slate-800">Sales Trend (Last 7 Days)</h3>
            <button className="p-2 hover:bg-slate-50 rounded-lg text-slate-400">
              <Calendar size={20} />
            </button>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={salesByDay}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="date" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#64748b', fontSize: 12 }} 
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#64748b', fontSize: 12 }}
                  tickFormatter={(val) => `Rs.${val/1000}k`}
                />
                <Tooltip 
                  cursor={{ fill: '#f8fafc' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="amount" fill="#10b981" radius={[6, 6, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Fast Moving Items Chart */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200"
        >
          <div className="flex justify-between items-center mb-8">
            <h3 className="text-lg font-bold text-slate-800">Fast Moving Medicines</h3>
            <button className="p-2 hover:bg-slate-50 rounded-lg text-slate-400">
              <Download size={20} />
            </button>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={fastMoving}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="count"
                >
                  {fastMoving.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444'][index % 5]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4">
            {fastMoving.map((item, idx) => (
              <div key={item.name} className="flex items-center space-x-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: ['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444'][idx % 5] }} />
                <span className="text-xs font-medium text-slate-600 truncate">{item.name}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
