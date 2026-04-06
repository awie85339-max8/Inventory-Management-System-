import React from 'react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, onSnapshot, query, Timestamp } from 'firebase/firestore';
import { 
  Stethoscope, 
  ShieldAlert, 
  User, 
  Calendar, 
  Search, 
  FileText,
  AlertTriangle
} from 'lucide-react';
import { motion } from 'motion/react';

export default function Clinical() {
  const [logs, setLogs] = React.useState<any[]>([]);
  const [products, setProducts] = React.useState<any[]>([]);
  const [searchTerm, setSearchTerm] = React.useState('');

  React.useEffect(() => {
    const unsubscribeLogs = onSnapshot(query(collection(db, 'narcoticLogs')), (snapshot) => {
      setLogs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'narcoticLogs'));

    const unsubscribeProducts = onSnapshot(query(collection(db, 'products')), (snapshot) => {
      setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'products'));

    return () => {
      unsubscribeLogs();
      unsubscribeProducts();
    };
  }, []);

  const filteredLogs = logs.filter(log => 
    log.patientName.toLowerCase().includes(searchTerm.toLowerCase()) || 
    log.doctorName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="bg-amber-50 border border-amber-100 p-6 rounded-3xl flex items-start space-x-4">
        <div className="bg-amber-100 p-3 rounded-2xl text-amber-600">
          <ShieldAlert size={24} />
        </div>
        <div>
          <h2 className="text-lg font-bold text-amber-900">Regulatory Compliance</h2>
          <p className="text-sm text-amber-800/70 leading-relaxed">
            All narcotic and controlled substance sales are logged here automatically. This register is mandatory for DRAP (Drug Regulatory Authority of Pakistan) audits. Ensure patient and doctor details are accurate.
          </p>
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input
            type="text"
            placeholder="Search by patient or doctor name..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none shadow-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Date & Time</th>
              <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Medicine</th>
              <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Patient</th>
              <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Prescribing Doctor</th>
              <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Sale ID</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredLogs.map((log) => {
              const product = products.find(p => p.id === log.productId);
              return (
                <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                  <td className="p-4">
                    <div className="flex items-center text-sm text-slate-600">
                      <Calendar size={14} className="mr-2 text-slate-400" />
                      {log.timestamp instanceof Timestamp ? log.timestamp.toDate().toLocaleString() : new Date(log.timestamp).toLocaleString()}
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center space-x-2">
                      <div className="w-8 h-8 bg-amber-100 text-amber-600 rounded-lg flex items-center justify-center">
                        <AlertTriangle size={16} />
                      </div>
                      <span className="font-bold text-slate-800">{product?.name || 'Unknown'}</span>
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center text-sm text-slate-700 font-medium">
                      <User size={14} className="mr-2 text-slate-400" />
                      {log.patientName}
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center text-sm text-slate-700">
                      <Stethoscope size={14} className="mr-2 text-slate-400" />
                      Dr. {log.doctorName}
                    </div>
                  </td>
                  <td className="p-4 text-right">
                    <span className="text-xs font-mono text-slate-400">#{log.saleId.slice(-8)}</span>
                  </td>
                </tr>
              );
            })}
            {filteredLogs.length === 0 && (
              <tr>
                <td colSpan={5} className="p-12 text-center text-slate-400 italic">
                  No narcotic logs found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
