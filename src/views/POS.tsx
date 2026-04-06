import React from 'react';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { collection, addDoc, updateDoc, doc, onSnapshot, query, Timestamp, getDoc } from 'firebase/firestore';
import { 
  Search, 
  ShoppingCart, 
  Trash2, 
  Plus, 
  Minus, 
  AlertTriangle, 
  CheckCircle2, 
  Receipt,
  Camera,
  User,
  Stethoscope
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { checkDrugInteractions } from '../services/geminiService';

export default function POS() {
  const [products, setProducts] = React.useState<any[]>([]);
  const [batches, setBatches] = React.useState<any[]>([]);
  const [cart, setCart] = React.useState<any[]>([]);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [interactionWarning, setInteractionWarning] = React.useState<string | null>(null);
  const [isCheckingInteractions, setIsCheckingInteractions] = React.useState(false);
  const [isProcessing, setIsProcessing] = React.useState(false);
  const [showReceipt, setShowReceipt] = React.useState<any>(null);

  // Narcotic Log Info
  const [narcoticInfo, setNarcoticInfo] = React.useState({
    patientName: '',
    doctorName: ''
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

  const addToCart = (product: any) => {
    const availableBatches = batches
      .filter(b => b.productId === product.id && b.quantity > 0)
      .sort((a, b) => {
        const dateA = a.expiryDate instanceof Timestamp ? a.expiryDate.toDate() : new Date(a.expiryDate);
        const dateB = b.expiryDate instanceof Timestamp ? b.expiryDate.toDate() : new Date(b.expiryDate);
        return dateA.getTime() - dateB.getTime();
      });

    if (availableBatches.length === 0) {
      alert('Out of stock!');
      return;
    }

    const batch = availableBatches[0]; // FIFO: Oldest batch first
    const existingItem = cart.find(item => item.productId === product.id && item.batchId === batch.id);

    if (existingItem) {
      if (existingItem.quantity + 1 > batch.quantity) {
        alert('Not enough stock in this batch!');
        return;
      }
      setCart(cart.map(item => 
        item.productId === product.id && item.batchId === batch.id 
          ? { ...item, quantity: item.quantity + 1 } 
          : item
      ));
    } else {
      setCart([...cart, {
        productId: product.id,
        name: product.name,
        batchId: batch.id,
        batchNumber: batch.batchNumber,
        quantity: 1,
        unitPrice: batch.sellingPrice,
        isControlled: product.isControlled
      }]);
    }
  };

  const removeFromCart = (productId: string, batchId: string) => {
    setCart(cart.filter(item => !(item.productId === productId && item.batchId === batchId)));
  };

  const updateQuantity = (productId: string, batchId: string, delta: number) => {
    setCart(cart.map(item => {
      if (item.productId === productId && item.batchId === batchId) {
        const batch = batches.find(b => b.id === batchId);
        const newQty = item.quantity + delta;
        if (newQty > 0 && newQty <= batch.quantity) {
          return { ...item, quantity: newQty };
        }
      }
      return item;
    }));
  };

  // Check for interactions when cart changes
  React.useEffect(() => {
    const checkInteractions = async () => {
      if (cart.length < 2) {
        setInteractionWarning(null);
        return;
      }
      setIsCheckingInteractions(true);
      const warning = await checkDrugInteractions(cart.map(item => item.name));
      setInteractionWarning(warning);
      setIsCheckingInteractions(false);
    };

    const timeoutId = setTimeout(checkInteractions, 1000);
    return () => clearTimeout(timeoutId);
  }, [cart.map(item => item.productId).join(',')]);

  const subtotal = cart.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
  const tax = subtotal * 0.05; // 5% GST
  const total = subtotal + tax;

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    
    const hasControlled = cart.some(item => item.isControlled);
    if (hasControlled && (!narcoticInfo.patientName || !narcoticInfo.doctorName)) {
      alert('Please provide Patient and Doctor details for controlled substances.');
      return;
    }

    setIsProcessing(true);
    try {
      const saleData = {
        timestamp: Timestamp.now(),
        items: cart.map(item => ({
          productId: item.productId,
          batchId: item.batchId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          subtotal: item.quantity * item.unitPrice
        })),
        totalAmount: subtotal,
        tax: tax,
        finalAmount: total,
        pharmacistId: auth.currentUser?.uid || 'anonymous'
      };

      const saleRef = await addDoc(collection(db, 'sales'), saleData);

      // Update Stock and Create Narcotic Logs
      for (const item of cart) {
        const batchRef = doc(db, 'batches', item.batchId);
        const batchSnap = await getDoc(batchRef);
        if (batchSnap.exists()) {
          const currentQty = batchSnap.data().quantity;
          await updateDoc(batchRef, { quantity: currentQty - item.quantity });
        }

        if (item.isControlled) {
          await addDoc(collection(db, 'narcoticLogs'), {
            saleId: saleRef.id,
            productId: item.productId,
            patientName: narcoticInfo.patientName,
            doctorName: narcoticInfo.doctorName,
            timestamp: Timestamp.now()
          });
        }
      }

      setShowReceipt({ ...saleData, id: saleRef.id, items: cart });
      setCart([]);
      setNarcoticInfo({ patientName: '', doctorName: '' });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'sales');
    } finally {
      setIsProcessing(false);
    }
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.formula.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-[calc(100vh-12rem)]">
      {/* Product Selection */}
      <div className="lg:col-span-7 flex flex-col space-y-6 overflow-hidden">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={22} />
          <input
            type="text"
            placeholder="Search or scan barcode..."
            className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none shadow-sm text-lg"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex-1 overflow-y-auto pr-2 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredProducts.map((product) => {
              const productBatches = batches.filter(b => b.productId === product.id && b.quantity > 0);
              const totalStock = productBatches.reduce((sum, b) => sum + b.quantity, 0);
              
              return (
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  key={product.id}
                  onClick={() => addToCart(product)}
                  disabled={totalStock === 0}
                  className={`p-4 bg-white border border-slate-200 rounded-2xl text-left hover:border-emerald-500 hover:shadow-md transition-all flex justify-between items-center ${totalStock === 0 ? 'opacity-50 grayscale' : ''}`}
                >
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <h3 className="font-bold text-slate-800">{product.name}</h3>
                      {product.isControlled && <span className="bg-amber-100 text-amber-700 text-[10px] px-1.5 py-0.5 rounded font-bold uppercase">Controlled</span>}
                    </div>
                    <p className="text-xs text-slate-500 truncate">{product.formula}</p>
                    <div className="mt-2 flex items-center space-x-3">
                      <span className="text-emerald-600 font-bold text-sm">Rs. {productBatches[0]?.sellingPrice || 0}</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${totalStock < 20 ? 'bg-red-100 text-red-600' : 'bg-slate-100 text-slate-600'}`}>
                        {totalStock} in stock
                      </span>
                    </div>
                  </div>
                  <div className="bg-emerald-50 text-emerald-600 p-2 rounded-xl">
                    <Plus size={20} />
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Cart / Billing */}
      <div className="lg:col-span-5 flex flex-col bg-white border border-slate-200 rounded-3xl shadow-xl overflow-hidden">
        <div className="p-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
          <h2 className="text-xl font-bold text-slate-800 flex items-center">
            <ShoppingCart className="mr-2 text-emerald-600" size={24} />
            Current Order
          </h2>
          <span className="bg-emerald-600 text-white text-xs font-bold px-3 py-1 rounded-full">
            {cart.length} Items
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <AnimatePresence mode="popLayout">
            {cart.map((item) => (
              <motion.div
                layout
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                key={`${item.productId}-${item.batchId}`}
                className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100"
              >
                <div className="flex-1 mr-4">
                  <p className="font-bold text-slate-800 text-sm">{item.name}</p>
                  <p className="text-[10px] text-slate-400 font-medium">Batch: {item.batchNumber}</p>
                  <p className="text-xs font-bold text-emerald-600 mt-1">Rs. {item.unitPrice}</p>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="flex items-center bg-white border border-slate-200 rounded-xl p-1">
                    <button 
                      onClick={() => updateQuantity(item.productId, item.batchId, -1)}
                      className="p-1 hover:bg-slate-100 rounded-lg text-slate-500"
                    >
                      <Minus size={16} />
                    </button>
                    <span className="w-8 text-center font-bold text-sm">{item.quantity}</span>
                    <button 
                      onClick={() => updateQuantity(item.productId, item.batchId, 1)}
                      className="p-1 hover:bg-slate-100 rounded-lg text-slate-500"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                  <button 
                    onClick={() => removeFromCart(item.productId, item.batchId)}
                    className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {cart.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-4 opacity-40 py-12">
              <ShoppingCart size={64} />
              <p className="font-medium">Your cart is empty</p>
            </div>
          )}

          {/* Clinical Alerts Area */}
          <AnimatePresence>
            {isCheckingInteractions && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="p-4 bg-blue-50 border border-blue-100 rounded-2xl flex items-center text-blue-700 text-xs font-medium"
              >
                <div className="animate-spin mr-3">
                  <Stethoscope size={16} />
                </div>
                AI Clinical Pharmacist is checking for interactions...
              </motion.div>
            )}
            {interactionWarning && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-start text-red-700"
              >
                <AlertTriangle size={20} className="mr-3 flex-shrink-0 mt-0.5" />
                <div className="text-xs">
                  <p className="font-bold mb-1 uppercase tracking-wider">Clinical Warning</p>
                  <p className="leading-relaxed">{interactionWarning}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Narcotic Info Form */}
          {cart.some(item => item.isControlled) && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="p-4 bg-amber-50 border border-amber-100 rounded-2xl space-y-3"
            >
              <div className="flex items-center text-amber-800 font-bold text-xs uppercase tracking-wider">
                <ShieldIcon size={16} className="mr-2" />
                Narcotic Log Required
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Patient Name"
                  className="w-full px-3 py-2 bg-white border border-amber-200 rounded-lg text-xs outline-none focus:ring-1 focus:ring-amber-500"
                  value={narcoticInfo.patientName}
                  onChange={e => setNarcoticInfo({ ...narcoticInfo, patientName: e.target.value })}
                />
                <input
                  type="text"
                  placeholder="Doctor Name"
                  className="w-full px-3 py-2 bg-white border border-amber-200 rounded-lg text-xs outline-none focus:ring-1 focus:ring-amber-500"
                  value={narcoticInfo.doctorName}
                  onChange={e => setNarcoticInfo({ ...narcoticInfo, doctorName: e.target.value })}
                />
              </div>
            </motion.div>
          )}
        </div>

        <div className="p-6 bg-slate-50 border-t border-slate-100 space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-slate-500 text-sm">
              <span>Subtotal</span>
              <span>Rs. {subtotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-slate-500 text-sm">
              <span>Tax (5%)</span>
              <span>Rs. {tax.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-slate-800 text-xl font-black pt-2 border-t border-slate-200">
              <span>Total</span>
              <span className="text-emerald-700">Rs. {total.toLocaleString()}</span>
            </div>
          </div>

          <div className="flex gap-3">
            <button className="p-4 bg-slate-200 text-slate-600 rounded-2xl hover:bg-slate-300 transition-colors">
              <Camera size={24} />
            </button>
            <button
              disabled={cart.length === 0 || isProcessing}
              onClick={handleCheckout}
              className="flex-1 bg-emerald-600 text-white font-bold py-4 rounded-2xl hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-100 disabled:opacity-50 disabled:shadow-none flex items-center justify-center"
            >
              {isProcessing ? (
                <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <CheckCircle2 size={20} className="mr-2" />
                  Complete Transaction
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Receipt Modal */}
      <AnimatePresence>
        {showReceipt && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden"
            >
              <div className="p-8 text-center space-y-4">
                <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                  <Receipt size={32} />
                </div>
                <h2 className="text-2xl font-bold text-slate-800">Payment Successful!</h2>
                <p className="text-slate-500">Transaction ID: {showReceipt.id}</p>
                
                <div className="border-y border-dashed border-slate-200 py-6 my-6 text-left space-y-3">
                  {showReceipt.items.map((item: any) => (
                    <div key={item.productId} className="flex justify-between text-sm">
                      <span className="text-slate-600">{item.name} x {item.quantity}</span>
                      <span className="font-bold text-slate-800">Rs. {item.unitPrice * item.quantity}</span>
                    </div>
                  ))}
                  <div className="pt-3 border-t border-slate-100 flex justify-between font-bold text-lg">
                    <span>Total Paid</span>
                    <span className="text-emerald-600">Rs. {showReceipt.finalAmount.toLocaleString()}</span>
                  </div>
                </div>

                <button
                  onClick={() => setShowReceipt(null)}
                  className="w-full bg-slate-900 text-white font-bold py-4 rounded-2xl hover:bg-slate-800 transition-all"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ShieldIcon({ size, className }: { size: number, className?: string }) {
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
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
    </svg>
  );
}
