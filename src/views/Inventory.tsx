import React from 'react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot, query, Timestamp } from 'firebase/firestore';
import { 
  Plus, 
  Search, 
  Filter, 
  Edit2, 
  Trash2, 
  ChevronRight, 
  Package, 
  Layers,
  ThermometerSnowflake,
  Sun,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function Inventory() {
  const [products, setProducts] = React.useState<any[]>([]);
  const [batches, setBatches] = React.useState<any[]>([]);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [isAddProductOpen, setIsAddProductOpen] = React.useState(false);
  const [isAddBatchOpen, setIsAddBatchOpen] = React.useState(false);
  const [selectedProduct, setSelectedProduct] = React.useState<any>(null);

  // Form States
  const [newProduct, setNewProduct] = React.useState({
    name: '',
    formula: '',
    therapeuticClass: '',
    dosageForm: 'Tablet',
    storageRequirement: 'Room Temperature',
    reorderLevel: 10,
    isControlled: false
  });

  const [newBatch, setNewBatch] = React.useState({
    productId: '',
    batchNumber: '',
    expiryDate: '',
    quantity: 0,
    purchasePrice: 0,
    sellingPrice: 0
  });

  React.useEffect(() => {
    const unsubscribeProducts = onSnapshot(query(collection(db, 'products')), (snapshot) => {
      setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'products'));

    const unsubscribeBatches = onSnapshot(query(collection(db, 'batches')), (snapshot) => {
      setBatches(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'batches'));

    return () => {
      unsubscribeProducts();
      unsubscribeBatches();
    };
  }, []);

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'products'), newProduct);
      setIsAddProductOpen(false);
      setNewProduct({
        name: '',
        formula: '',
        therapeuticClass: '',
        dosageForm: 'Tablet',
        storageRequirement: 'Room Temperature',
        reorderLevel: 10,
        isControlled: false
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'products');
    }
  };

  const handleAddBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'batches'), {
        ...newBatch,
        expiryDate: Timestamp.fromDate(new Date(newBatch.expiryDate))
      });
      setIsAddBatchOpen(false);
      setNewBatch({
        productId: '',
        batchNumber: '',
        expiryDate: '',
        quantity: 0,
        purchasePrice: 0,
        sellingPrice: 0
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'batches');
    }
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.formula.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input
            type="text"
            placeholder="Search medicines by name or formula..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all shadow-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsAddProductOpen(true)}
            className="bg-emerald-600 text-white px-4 py-2.5 rounded-xl font-bold flex items-center hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200"
          >
            <Plus size={20} className="mr-2" />
            Add Product
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* Product List */}
        <div className="xl:col-span-2 space-y-4">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Medicine</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Category</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Stock</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Storage</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((product) => {
                  const productBatches = batches.filter(b => b.productId === product.id);
                  const totalStock = productBatches.reduce((sum, b) => sum + b.quantity, 0);
                  const isLowStock = totalStock <= product.reorderLevel;

                  return (
                    <tr 
                      key={product.id} 
                      className={`hover:bg-slate-50 transition-colors cursor-pointer ${selectedProduct?.id === product.id ? 'bg-emerald-50/50' : ''}`}
                      onClick={() => setSelectedProduct(product)}
                    >
                      <td className="p-4">
                        <div className="flex items-center space-x-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${product.isControlled ? 'bg-amber-100 text-amber-600' : 'bg-emerald-100 text-emerald-600'}`}>
                            <Package size={20} />
                          </div>
                          <div>
                            <p className="font-bold text-slate-800">{product.name}</p>
                            <p className="text-xs text-slate-500">{product.formula}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <span className="px-2 py-1 bg-slate-100 text-slate-600 rounded-md text-xs font-medium">
                          {product.therapeuticClass}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center space-x-2">
                          <span className={`font-bold ${isLowStock ? 'text-red-600' : 'text-slate-700'}`}>
                            {totalStock}
                          </span>
                          {isLowStock && <AlertCircle size={14} className="text-red-500" />}
                        </div>
                      </td>
                      <td className="p-4">
                        {product.storageRequirement === 'Cold Chain' ? (
                          <div className="flex items-center text-blue-600 text-xs font-bold">
                            <ThermometerSnowflake size={14} className="mr-1" />
                            Cold
                          </div>
                        ) : (
                          <div className="flex items-center text-orange-600 text-xs font-bold">
                            <Sun size={14} className="mr-1" />
                            Room
                          </div>
                        )}
                      </td>
                      <td className="p-4 text-right">
                        <button className="p-2 text-slate-400 hover:text-emerald-600 transition-colors">
                          <Edit2 size={18} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Batch Details / Side Panel */}
        <div className="space-y-6">
          {selectedProduct ? (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden sticky top-24"
            >
              <div className="p-6 bg-emerald-900 text-white">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-xl font-bold">{selectedProduct.name}</h3>
                    <p className="text-emerald-200 text-sm">{selectedProduct.formula}</p>
                  </div>
                  <button 
                    onClick={() => {
                      setNewBatch(prev => ({ ...prev, productId: selectedProduct.id }));
                      setIsAddBatchOpen(true);
                    }}
                    className="bg-white/20 hover:bg-white/30 p-2 rounded-lg transition-colors"
                  >
                    <Plus size={20} />
                  </button>
                </div>
              </div>
              <div className="p-6 space-y-6">
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Active Batches</h4>
                  <div className="space-y-3">
                    {batches.filter(b => b.productId === selectedProduct.id).map(batch => (
                      <div key={batch.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex justify-between items-center">
                        <div>
                          <p className="text-sm font-bold text-slate-800">Batch: {batch.batchNumber}</p>
                          <p className="text-xs text-slate-500">
                            Exp: {batch.expiryDate instanceof Timestamp ? batch.expiryDate.toDate().toLocaleDateString() : new Date(batch.expiryDate).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-emerald-600">{batch.quantity} units</p>
                          <p className="text-xs text-slate-400">Rs. {batch.sellingPrice}</p>
                        </div>
                      </div>
                    ))}
                    {batches.filter(b => b.productId === selectedProduct.id).length === 0 && (
                      <div className="text-center py-8 text-slate-400 italic text-sm">
                        No batches found for this product.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="bg-slate-100 border-2 border-dashed border-slate-200 rounded-2xl p-12 text-center flex flex-col items-center justify-center text-slate-400">
              <Layers size={48} className="mb-4 opacity-20" />
              <p className="font-medium">Select a medicine to view batch details and stock history.</p>
            </div>
          )}
        </div>
      </div>

      {/* Add Product Modal */}
      <AnimatePresence>
        {isAddProductOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-emerald-50">
                <h2 className="text-xl font-bold text-emerald-900">Add New Medicine</h2>
                <button onClick={() => setIsAddProductOpen(false)} className="text-slate-400 hover:text-slate-600">
                  <XIcon size={24} />
                </button>
              </div>
              <form onSubmit={handleAddProduct} className="p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Medicine Name</label>
                  <input
                    required
                    type="text"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                    value={newProduct.name}
                    onChange={e => setNewProduct({ ...newProduct, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Generic Formula</label>
                  <input
                    required
                    type="text"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                    value={newProduct.formula}
                    onChange={e => setNewProduct({ ...newProduct, formula: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Therapeutic Class</label>
                  <input
                    required
                    type="text"
                    placeholder="e.g., Antibiotic, Analgesic"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                    value={newProduct.therapeuticClass}
                    onChange={e => setNewProduct({ ...newProduct, therapeuticClass: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Dosage Form</label>
                  <select
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                    value={newProduct.dosageForm}
                    onChange={e => setNewProduct({ ...newProduct, dosageForm: e.target.value })}
                  >
                    <option>Tablet</option>
                    <option>Syrup</option>
                    <option>Injection</option>
                    <option>Cream/Ointment</option>
                    <option>Inhaler</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Storage Requirement</label>
                  <select
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                    value={newProduct.storageRequirement}
                    onChange={e => setNewProduct({ ...newProduct, storageRequirement: e.target.value })}
                  >
                    <option>Room Temperature</option>
                    <option>Cold Chain</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Reorder Level (Min Stock)</label>
                  <input
                    required
                    type="number"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                    value={newProduct.reorderLevel}
                    onChange={e => setNewProduct({ ...newProduct, reorderLevel: parseInt(e.target.value) })}
                  />
                </div>
                <div className="md:col-span-2 flex items-center space-x-3 p-4 bg-amber-50 border border-amber-100 rounded-2xl">
                  <input
                    type="checkbox"
                    id="controlled"
                    className="w-5 h-5 text-emerald-600 rounded focus:ring-emerald-500"
                    checked={newProduct.isControlled}
                    onChange={e => setNewProduct({ ...newProduct, isControlled: e.target.checked })}
                  />
                  <label htmlFor="controlled" className="text-sm font-bold text-amber-900">
                    This is a Narcotic / Controlled Substance
                  </label>
                </div>
                <div className="md:col-span-2 pt-4">
                  <button
                    type="submit"
                    className="w-full bg-emerald-600 text-white py-4 rounded-2xl font-bold hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-100"
                  >
                    Save Product
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Batch Modal */}
      <AnimatePresence>
        {isAddBatchOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-blue-50">
                <h2 className="text-xl font-bold text-blue-900">Add Stock Batch</h2>
                <button onClick={() => setIsAddBatchOpen(false)} className="text-slate-400 hover:text-slate-600">
                  <XIcon size={24} />
                </button>
              </div>
              <form onSubmit={handleAddBatch} className="p-8 space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Batch Number</label>
                  <input
                    required
                    type="text"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                    value={newBatch.batchNumber}
                    onChange={e => setNewBatch({ ...newBatch, batchNumber: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700">Expiry Date</label>
                    <input
                      required
                      type="date"
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                      value={newBatch.expiryDate}
                      onChange={e => setNewBatch({ ...newBatch, expiryDate: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700">Quantity</label>
                    <input
                      required
                      type="number"
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                      value={newBatch.quantity}
                      onChange={e => setNewBatch({ ...newBatch, quantity: parseInt(e.target.value) })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700">Purchase Price</label>
                    <input
                      required
                      type="number"
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                      value={newBatch.purchasePrice}
                      onChange={e => setNewBatch({ ...newBatch, purchasePrice: parseFloat(e.target.value) })}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700">Selling Price</label>
                    <input
                      required
                      type="number"
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                      value={newBatch.sellingPrice}
                      onChange={e => setNewBatch({ ...newBatch, sellingPrice: parseFloat(e.target.value) })}
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-xl shadow-blue-100"
                >
                  Add Batch to Stock
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function XIcon({ size, className }: { size: number, className?: string }) {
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
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}
