import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Search, Plus, Trash2, Download, X, ShoppingCart, ChevronRight, Heart, UtensilsCrossed, ArrowLeft, CheckCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import html2pdf from 'html2pdf.js';
import { groceryItems } from './data/groceryItems';

const UNITS = ['kg', 'g', 'litre', 'ml', 'pieces', 'set'];

const CATEGORIES = [
  { id: 'Provisions', name_en: 'Provisions', name_ta: 'மளிகை பொருட்கள்', color: '#2E7D32' },
  { id: 'Fruits & Veg', name_en: 'Vegetables', name_ta: 'பழங்கள் & காய்கறிகள்', color: '#558B2F' },
  { id: 'Dairy', name_en: 'Dairy', name_ta: 'பால் & முட்டை', color: '#1565C0' },
  { id: 'Snacks', name_en: 'Snacks', name_ta: 'சிற்றுண்டி & பானங்கள்', color: '#EF6C00' },
  { id: 'Puja', name_en: 'Puja', name_ta: 'பூஜை பொருட்கள்', color: '#EF6C00' },
  { id: 'Household', name_en: 'Household', name_ta: 'வீட்டு உபயோகப் பொருட்கள்', color: '#1565C0' },
  { id: 'Personal Care', name_en: 'Personal Care', name_ta: 'தனிப்பட்ட பராமரிப்பு', color: '#AD1457' },
  { id: 'Healthy & Beauty', name_en: 'Healthy & Beauty', name_ta: 'ஆரோக்கியம் & அழகு', color: '#AD1457' },
  { id: 'Stationery', name_en: 'Stationery', name_ta: 'எழுதுபொருட்கள்', color: '#1565C0' },
  { id: 'Custom', name_en: 'Custom', name_ta: 'விருப்பமானவை', color: '#2E7D32' }
];

export default function App() {
  const [selectedItems, setSelectedItems] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Provisions');
  const [selectedSubcategory, setSelectedSubcategory] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false);
  const [activeItem, setActiveItem] = useState(null);
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState('kg');
  const [error, setError] = useState('');
  const [isCartView, setIsCartView] = useState(false);
  const [toast, setToast] = useState(null);
  const [customItemName, setCustomItemName] = useState('');

  const pdfRef = useRef(null);
  const listRef = useRef(null);

  const toggleCartView = () => {
    setIsCartView(!isCartView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const subcategories = useMemo(() => {
    const subs = groceryItems
      .filter(item => {
        if (selectedCategory === 'Puja') return item.subcategory === 'Puja Items';
        if (selectedCategory === 'Household') return item.category === 'Household' && item.subcategory !== 'Puja Items';
        return item.category === selectedCategory;
      })
      .map(item => item.subcategory);
    return ['All', ...Array.from(new Set(subs))];
  }, [selectedCategory]);

  useEffect(() => {
    if (subcategories.length > 0 && !searchQuery) {
      setSelectedSubcategory('All');
    }
  }, [subcategories, searchQuery]);

  const handleAddCustomItem = () => {
    if (!customItemName.trim()) return;
    
    const newItem = {
      id: `custom-${Date.now()}`,
      name_en: customItemName,
      name_ta: customItemName,
      category: 'Custom',
      subcategory: 'My Items',
      isCustom: true
    };
    
    handleSelectItem(newItem);
    setCustomItemName('');
  };

  const filteredItems = useMemo(() => {
    const query = searchQuery.toLowerCase();
    return groceryItems.filter(
      item => {
        const matchesSearch = item.name_en.toLowerCase().includes(query) || item.name_ta.includes(query);
        if (searchQuery) return matchesSearch;
        
        const matchesCategory = selectedCategory === 'Puja' 
          ? item.subcategory === 'Puja Items'
          : (selectedCategory === 'Household' 
              ? (item.category === 'Household' && item.subcategory !== 'Puja Items')
              : item.category === selectedCategory);
        const matchesSubcategory = selectedSubcategory === 'All' || item.subcategory === selectedSubcategory;
        return matchesSearch && matchesCategory && matchesSubcategory;
      }
    );
  }, [searchQuery, selectedCategory, selectedSubcategory]);

  const handleSelectItem = (item) => {
    const existing = selectedItems.find(i => i.id === item.id);
    setActiveItem(item);
    setQuantity(existing ? existing.quantity : '1');
    setUnit(existing ? existing.unit : (item.default_unit || 'pieces'));
    setError('');
    setIsModalOpen(true);
  };

  const handleAddToList = () => {
    if (!quantity || isNaN(quantity) || parseFloat(quantity) <= 0) {
      setError('தயவுசெய்து சரியான அளவை உள்ளிடவும் / Please enter a valid quantity');
      return;
    }

    setSelectedItems(prev => {
      const existingIndex = prev.findIndex(i => i.id === activeItem.id);
      const isUpdate = existingIndex > -1;
      
      setToast({
        message: isUpdate 
          ? `${activeItem.name_en} updated!` 
          : `${activeItem.name_en} added to list!`,
        type: 'success'
      });
      setTimeout(() => setToast(null), 3000);

      if (isUpdate) {
        const newList = [...prev];
        newList[existingIndex] = { ...activeItem, quantity, unit };
        return newList;
      }
      return [...prev, { ...activeItem, quantity, unit }];
    });
    setIsModalOpen(false);
    setActiveItem(null);
  };

  const handleRemoveItem = (id) => {
    setSelectedItems(prev => prev.filter(item => item.id !== id));
  };

  const handleClearAll = () => {
    setIsClearConfirmOpen(true);
  };

  const confirmClearAll = () => {
    setSelectedItems([]);
    setIsClearConfirmOpen(false);
  };

  const groupedSelectedItems = useMemo(() => {
    const groups = {};
    selectedItems.forEach(item => {
      const category = item.subcategory === 'Puja Items' ? 'Puja' : item.category;
      if (!groups[category]) {
        groups[category] = {};
      }
      if (!groups[category][item.subcategory]) {
        groups[category][item.subcategory] = [];
      }
      groups[category][item.subcategory].push(item);
    });
    return groups;
  }, [selectedItems]);

  const generatePDF = () => {
    if (selectedItems.length === 0) return;

    const element = pdfRef.current;
    const opt = {
      margin: 0.5,
      filename: `Grocery_List_${new Date().toLocaleDateString()}.pdf`,
      image: { type: 'jpeg' as const, quality: 0.98 },
      html2canvas: { 
        scale: 2,
        onclone: (clonedDoc) => {
          // Remove Tailwind/other stylesheets from cloned document to avoid oklch parsing errors
          const styles = clonedDoc.querySelectorAll('style, link[rel="stylesheet"]');
          styles.forEach(s => s.remove());
          
          // Add a basic style for the PDF content to ensure it's readable
          const style = clonedDoc.createElement('style');
          style.innerHTML = `
            body { color: #0f172a; background: #ffffff; }
            h1 { font-size: 28px; font-weight: bold; margin-bottom: 24px; border-bottom: 2px solid #059669; padding-bottom: 12px; color: #0f172a; }
            h2 { font-size: 22px; font-weight: bold; margin-bottom: 12px; border-bottom: 1px solid #e2e8f0; }
            h3 { font-size: 16px; font-weight: bold; color: #1e293b; margin-bottom: 8px; font-style: italic; }
            p { font-size: 14px; margin: 0; line-height: 1.5; }
          `;
          clonedDoc.head.appendChild(style);
        }
      },
      jsPDF: { unit: 'in' as const, format: 'letter' as const, orientation: 'portrait' as const }
    };

    html2pdf().set(opt).from(element).save();
  };

  return (
    <div className={`min-h-screen bg-slate-50 text-slate-900 font-sans pb-24 selection:bg-emerald-100 selection:text-emerald-900`}>
      {/* Header */}
      <header className="bg-white border-b-2 border-slate-100 sticky top-0 z-10 px-4 py-6 shadow-sm">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="bg-emerald-100 p-3 rounded-full shadow-inner">
              <UtensilsCrossed className="w-7 h-7 text-emerald-600" />
            </div>
            <div>
              <h1 className="text-3xl font-serif font-bold text-slate-900 tracking-tight">அம்மாவின் சமையல் பட்டியல்</h1>
              <p className="text-[10px] text-emerald-600/70 font-bold uppercase tracking-[0.2em] mt-1">Amma's Kitchen List</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div 
              onClick={toggleCartView}
              className="relative group cursor-pointer active:scale-95 transition-transform"
            >
              <div className={`p-2 rounded-full transition-colors ${isCartView ? 'bg-emerald-600 text-white' : 'group-hover:bg-slate-100'}`}>
                <ShoppingCart className={`w-7 h-7 transition-colors ${isCartView ? 'text-white' : selectedItems.length > 0 ? 'text-emerald-600' : 'text-slate-300 group-hover:text-slate-400'}`} />
              </div>
              {selectedItems.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-rose-600 text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center shadow-md ring-2 ring-white animate-bounce">
                  {selectedItems.length}
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 space-y-8 relative z-0">
        <AnimatePresence mode="wait">
          {isCartView ? (
            <motion.div
              key="cart-view"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <button 
                onClick={() => setIsCartView(false)}
                className="flex items-center gap-2 text-emerald-600 font-bold hover:text-emerald-700 transition-colors group"
              >
                <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                தொடர்ந்து வாங்க / Back to Shopping
              </button>

              {/* Selected Items Summary */}
              {selectedItems.length > 0 ? (
                <section 
                  ref={listRef}
                  className="bg-slate-50 rounded-[2rem] p-8 shadow-xl border-2 border-slate-100 relative overflow-hidden"
                >
                  {/* Decorative Corner */}
                  <div className="absolute -top-10 -right-10 w-32 h-32 bg-emerald-200/20 rounded-full blur-3xl" />
                  
                  <div className="flex items-center justify-between mb-8 relative z-10">
                    <h2 className="text-2xl font-serif font-bold flex items-center gap-3 text-slate-900">
                      <div className="bg-rose-50 p-2 rounded-full shadow-sm">
                        <Heart className="w-5 h-5 text-rose-500 fill-rose-500" />
                      </div>
                      பட்டியல் / My List
                    </h2>
                    <button 
                      onClick={handleClearAll}
                      className="text-[10px] text-rose-600 font-bold uppercase tracking-[0.2em] hover:bg-rose-100/50 px-4 py-2 rounded-full transition-all border border-rose-100 bg-white/50"
                    >
                      Clear All
                    </button>
                  </div>
                  
                  <div className="space-y-4 relative z-10">
                    <AnimatePresence initial={false}>
                      {selectedItems.map((item) => (
                        <motion.div
                          key={item.id}
                          layout
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
                          className="flex items-center justify-between p-4 bg-white/80 rounded-2xl border border-slate-100/50 shadow-sm hover:shadow-md transition-shadow group"
                        >
                          <div className="flex-1">
                            <p className="font-serif text-lg font-bold text-slate-900 leading-tight">{item.name_en}</p>
                            <p className="text-sm text-slate-600 font-medium">{item.name_ta}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-xs bg-slate-100 text-slate-800 px-2 py-0.5 rounded-full font-bold">
                                {item.quantity} {item.unit}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <button 
                              onClick={() => handleSelectItem(item)}
                              className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-full transition-all"
                            >
                              <Plus className="w-5 h-5" />
                            </button>
                            <button 
                              onClick={() => handleRemoveItem(item.id)}
                              className="p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-full transition-all"
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                  
                  <button
                    onClick={generatePDF}
                    className="w-full mt-8 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-4 rounded-2xl shadow-lg shadow-emerald-600/20 transition-all flex items-center justify-center gap-3 active:scale-[0.98]"
                  >
                    <Download className="w-5 h-5" />
                    பட்டியலை பதிவிறக்கவும் / Download List
                  </button>

                  <div className="mt-8 pt-6 border-t border-slate-200 text-center">
                    <p className="text-slate-400 font-serif italic flex items-center justify-center gap-2">
                      அன்புடன் தயாரிக்கப்பட்டது <Heart className="w-4 h-4 text-rose-500 fill-rose-500" /> Made with Love
                    </p>
                  </div>
                </section>
              ) : (
                <div className="text-center py-20 bg-slate-50 rounded-[3rem] border-2 border-dashed border-slate-200">
                  <div className="bg-white w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
                    <ShoppingCart className="w-10 h-10 text-slate-300" />
                  </div>
                  <h3 className="text-2xl font-serif font-bold text-slate-900 mb-2">உங்கள் பட்டியல் காலியாக உள்ளது</h3>
                  <p className="text-slate-400 font-medium">Your list is empty. Start adding items!</p>
                  <button 
                    onClick={() => setIsCartView(false)}
                    className="mt-8 px-8 py-3 bg-emerald-600 text-white rounded-full font-bold shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 transition-all"
                  >
                    பொருட்களைத் தேடு / Browse Items
                  </button>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="shopping-view"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-8"
            >
              {/* Search Bar */}
              <div className="space-y-4">
                <div className="relative group">
                  <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 group-focus-within:text-emerald-500 transition-colors" />
                  <input
                    type="text"
                    placeholder="தேடுக... / Search items..."
                    className="w-full pl-14 pr-6 py-5 bg-white border-2 border-slate-50 rounded-[2rem] shadow-sm focus:outline-none focus:ring-4 focus:ring-emerald-500/5 focus:border-slate-200 transition-all text-lg font-serif placeholder:text-slate-300"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                {/* Custom Item Quick Add */}
                <div className="bg-white p-4 rounded-[2rem] border-2 border-slate-50 shadow-sm flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    placeholder="விருப்பமான பொருள்? / Add custom item..."
                    className="flex-1 px-6 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:outline-none focus:border-emerald-200 transition-all font-serif"
                    value={customItemName}
                    onChange={(e) => setCustomItemName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddCustomItem()}
                  />
                  <button
                    onClick={handleAddCustomItem}
                    disabled={!customItemName.trim()}
                    className="px-8 py-4 bg-emerald-600 text-white rounded-2xl font-bold shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 disabled:opacity-50 disabled:shadow-none transition-all flex items-center justify-center gap-2"
                  >
                    <Plus className="w-5 h-5" />
                    சேர் / Add
                  </button>
                </div>
              </div>

              {/* Category Selection */}
              {!searchQuery && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 px-1">
                    {CATEGORIES.map((cat) => (
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        key={cat.id}
                        onClick={() => setSelectedCategory(cat.id)}
                        className={`px-4 py-4 rounded-[1.5rem] font-bold transition-all border-2 text-center ${
                          selectedCategory === cat.id ? 'shadow-lg scale-105' : 'hover:bg-slate-50/30'
                        }`}
                        style={{
                          backgroundColor: selectedCategory === cat.id ? cat.color : '#FAFBF7',
                          borderColor: cat.color,
                          color: selectedCategory === cat.id ? '#FFFFFF' : '#1A1A1A'
                        }}
                      >
                        <p className={`text-[10px] uppercase tracking-[0.2em] mb-1 ${selectedCategory === cat.id ? 'text-white/80' : 'text-slate-800/60'}`}>{cat.name_en}</p>
                        <p className="text-base sm:text-lg font-serif">{cat.name_ta}</p>
                      </motion.button>
                    ))}
                  </div>

                  {/* Subcategory Selection */}
                  <div className="flex flex-wrap gap-2 px-1">
                    {subcategories.map((sub) => (
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        key={sub}
                        onClick={() => setSelectedSubcategory(sub)}
                        className={`px-6 py-2.5 rounded-full font-bold transition-all border-2 text-sm ${
                          selectedSubcategory === sub
                            ? 'shadow-sm'
                            : 'bg-white border-slate-50 text-slate-800/40 hover:border-slate-200'
                        }`}
                        style={{
                          backgroundColor: selectedSubcategory === sub ? `${CATEGORIES.find(c => c.id === selectedCategory)?.color}15` : '#FFFFFF',
                          borderColor: selectedSubcategory === sub ? CATEGORIES.find(c => c.id === selectedCategory)?.color : '#F1F5F9',
                          color: selectedSubcategory === sub ? '#1A1A1A' : undefined
                        }}
                      >
                        {sub}
                      </motion.button>
                    ))}
                  </div>
                </div>
              )}

              {/* Item Grid */}
              <section className="space-y-12">
                {!searchQuery && (
                  <div className="px-4 mb-4">
                    <h2 className="text-2xl font-serif font-bold text-slate-900 border-l-8 pl-4" style={{ borderColor: CATEGORIES.find(c => c.id === selectedCategory)?.color }}>
                      {CATEGORIES.find(c => c.id === selectedCategory)?.name_ta} / {CATEGORIES.find(c => c.id === selectedCategory)?.name_en}
                    </h2>
                  </div>
                )}
                {searchQuery ? (
                  <>
                    <h2 className="text-xl font-serif font-bold mb-6 px-4 flex items-center gap-3 text-slate-900 border-l-4 border-slate-300">
                      தேடல் முடிவுகள் / Search Results
                    </h2>
                    <motion.div 
                      key={`search-${searchQuery}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                    >
                      {filteredItems.map((item) => {
                        const isSelected = selectedItems.some(i => i.id === item.id);
                        return (
                          <motion.button
                            layout
                            key={item.id}
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => handleSelectItem(item)}
                            className={`flex items-center justify-between p-5 rounded-[1.5rem] border-2 transition-all text-left group relative overflow-hidden ${
                              isSelected 
                                ? 'bg-emerald-50 border-emerald-500 shadow-lg shadow-emerald-500/10' 
                                : 'bg-white border-slate-100 hover:border-emerald-400 shadow-sm hover:shadow-md'
                            }`}
                          >
                            {isSelected && (
                              <div className="absolute top-0 right-0 w-12 h-12 bg-emerald-500/10 rounded-bl-full flex items-center justify-center">
                                <CheckCircle className="w-4 h-4 text-emerald-600" />
                              </div>
                            )}
                            <div className="relative z-10">
                              <p className="text-lg font-serif font-bold text-slate-900 leading-tight mb-1 group-hover:text-emerald-600 transition-colors">{item.name_en}</p>
                              <p className="text-sm text-slate-600 font-medium">{item.name_ta}</p>
                            </div>
                            <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-all transform group-hover:scale-110 ${
                              isSelected ? 'bg-emerald-600 text-white shadow-md' : 'bg-slate-50 text-slate-300 group-hover:bg-emerald-50 group-hover:text-emerald-500'
                            }`}>
                              {isSelected ? <Plus className="w-6 h-6" /> : <ChevronRight className="w-6 h-6" />}
                            </div>
                          </motion.button>
                        );
                      })}
                    </motion.div>
                  </>
                ) : (
                  (selectedSubcategory === 'All' ? subcategories.filter(s => s !== 'All') : [selectedSubcategory]).map(sub => {
                    const itemsInSub = filteredItems.filter(i => i.subcategory === sub);
                    if (itemsInSub.length === 0) return null;
                    return (
                      <div key={sub} className="space-y-6">
                        <h2 className="text-xl font-serif font-bold px-4 flex items-center gap-3 text-slate-900 border-l-4 bg-slate-50/50 py-2 rounded-r-xl" style={{ borderColor: CATEGORIES.find(c => c.id === selectedCategory)?.color }}>
                          {sub}
                        </h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {itemsInSub.map((item) => {
                            const isSelected = selectedItems.some(i => i.id === item.id);
                            return (
                              <motion.button
                                layout
                                key={item.id}
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => handleSelectItem(item)}
                                className={`flex items-center justify-between p-5 rounded-[1.5rem] border-2 transition-all text-left group relative overflow-hidden ${
                                  isSelected 
                                    ? 'bg-emerald-50 border-emerald-500 shadow-lg shadow-emerald-500/10' 
                                    : 'bg-white border-slate-100 hover:border-emerald-400 shadow-sm hover:shadow-md'
                                }`}
                              >
                                {isSelected && (
                                  <div className="absolute top-0 right-0 w-12 h-12 bg-emerald-500/10 rounded-bl-full flex items-center justify-center">
                                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                                  </div>
                                )}
                                <div className="relative z-10">
                                  <p className="text-lg font-serif font-bold text-slate-900 leading-tight mb-1 group-hover:text-emerald-600 transition-colors">{item.name_en}</p>
                                  <p className="text-sm text-slate-600 font-medium">{item.name_ta}</p>
                                </div>
                                <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-all transform group-hover:scale-110 ${
                                  isSelected ? 'bg-emerald-600 text-white shadow-md' : 'bg-slate-50 text-slate-300 group-hover:bg-emerald-50 group-hover:text-emerald-500'
                                }`}>
                                  {isSelected ? <Plus className="w-6 h-6" /> : <ChevronRight className="w-6 h-6" />}
                                </div>
                              </motion.button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })
                )}
              </section>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Floating Cart Button */}
      <AnimatePresence>
        {!isCartView && selectedItems.length > 0 && (
          <motion.button
            initial={{ scale: 0, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0, opacity: 0, y: 20 }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={toggleCartView}
            className="fixed bottom-8 right-8 z-40 bg-emerald-600 text-white p-5 rounded-full shadow-2xl shadow-emerald-600/40 flex items-center gap-3 group"
          >
            <div className="relative">
              <ShoppingCart className="w-7 h-7" />
              <span className="absolute -top-2 -right-2 bg-rose-600 text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center ring-2 ring-white">
                {selectedItems.length}
              </span>
            </div>
            <span className="font-bold pr-2 hidden sm:block">பட்டியலைப் பார்க்க / View List</span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 50, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 50, x: '-50%' }}
            className="fixed bottom-24 left-1/2 z-[100] bg-slate-900 text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 min-w-[300px]"
          >
            <div className="bg-emerald-500 p-1 rounded-full">
              <CheckCircle className="w-5 h-5 text-white" />
            </div>
            <p className="font-medium">{toast.message}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="max-w-4xl mx-auto p-16 text-center border-t border-slate-100 mt-16 mb-24">
        <p className="text-slate-400 font-serif italic text-lg flex items-center justify-center gap-3">
          அன்புடன் தயாரிக்கப்பட்டது <Heart className="w-5 h-5 fill-rose-500 text-rose-500" /> Made with Love
        </p>
        <p className="text-[10px] text-slate-300 font-bold uppercase tracking-[0.3em] mt-4">For my favorite chef</p>
      </footer>

      {/* Clear Confirmation Modal */}
      <AnimatePresence>
        {isClearConfirmOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsClearConfirmOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-sm bg-white rounded-[2.5rem] p-8 shadow-2xl text-center border-t-4 border-rose-500"
            >
              <div className="bg-rose-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
                <Trash2 className="w-8 h-8 text-rose-500" />
              </div>
              <h3 className="text-2xl font-serif font-bold text-slate-900 mb-2">பட்டியலை அழிக்கவா?</h3>
              <p className="text-slate-600 font-medium mb-8 leading-relaxed">
                Are you sure you want to clear the entire list? This cannot be undone.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setIsClearConfirmOpen(false)}
                  className="py-4 rounded-2xl font-bold border-2 border-slate-100 text-slate-400 hover:border-slate-200 transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmClearAll}
                  className="py-4 rounded-2xl font-bold bg-rose-600 text-white shadow-lg shadow-rose-600/20 hover:bg-rose-700 transition-all"
                >
                  Yes, Clear
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Quantity Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="relative w-full max-w-md bg-white rounded-t-[3rem] sm:rounded-[3rem] p-10 shadow-2xl border-t-4 border-emerald-500"
            >
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h3 className="text-3xl font-serif font-bold text-slate-900">{activeItem?.name_ta}</h3>
                  <p className="text-slate-500 font-medium tracking-wide uppercase text-xs mt-1">{activeItem?.name_en}</p>
                </div>
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="p-3 bg-slate-50 rounded-full text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition-all"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-8">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-3 uppercase tracking-[0.2em]">
                    அளவு / Quantity
                  </label>
                  <input
                    type="number"
                    value={quantity}
                    onChange={(e) => {
                      setQuantity(e.target.value);
                      setError('');
                    }}
                    className={`w-full px-8 py-5 bg-slate-50/50 border-2 rounded-[2rem] text-3xl font-serif font-bold text-slate-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/5 transition-all ${
                      error ? 'border-rose-300 focus:border-rose-400' : 'border-slate-100 focus:border-emerald-400'
                    }`}
                    autoFocus
                  />
                  {error && (
                    <p className="text-xs text-rose-500 font-bold mt-2 px-4 italic">
                      {error}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-3 uppercase tracking-[0.2em]">
                    அலகு / Unit
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {UNITS.map((u) => (
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        key={u}
                        onClick={() => setUnit(u)}
                        className={`py-4 rounded-2xl font-bold border-2 transition-all ${
                          unit === u 
                            ? 'bg-emerald-600 border-emerald-600 text-white shadow-lg shadow-emerald-600/20' 
                            : 'bg-white border-slate-50 text-slate-400 hover:border-slate-200'
                        }`}
                      >
                        {u}
                      </motion.button>
                    ))}
                  </div>
                </div>

                <motion.button
                  whileHover={{ scale: 1.02, backgroundColor: '#059669' }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleAddToList}
                  className="w-full bg-emerald-600 text-white py-6 rounded-[2rem] font-bold text-xl shadow-xl shadow-emerald-600/20 active:scale-[0.98] transition-all mt-6"
                >
                  பட்டியலில் சேர் / Add to List
                </motion.button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Hidden PDF Content */}
      <div style={{ display: 'none' }}>
        <div ref={pdfRef} style={{ padding: '20px', color: '#0f172a', fontFamily: 'sans-serif', width: '800px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px' }}>
            <p style={{ fontSize: '14px', fontWeight: '500', margin: 0 }}>Date: {new Date().toLocaleDateString('en-GB', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric'
            })}</p>
            <p style={{ fontSize: '12px', color: '#64748b', margin: 0 }}>Grocery List</p>
          </div>
          
          <h1 style={{ fontSize: '28px', fontWeight: 'bold', marginBottom: '24px', borderBottom: '2px solid #059669', paddingBottom: '12px', color: '#0f172a' }}>Amma's Kitchen List</h1>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {Object.entries(groupedSelectedItems).map(([category, subs]) => {
              const categoryColor = CATEGORIES.find(c => c.id === category || c.name_en === category)?.color || '#047857';
              return (
                <div key={category} style={{ marginBottom: '20px' }}>
                  <h2 style={{ 
                    fontSize: '22px', 
                    fontWeight: 'bold', 
                    color: categoryColor, 
                    marginBottom: '10px', 
                    paddingBottom: '6px',
                    borderBottom: `1.5px solid ${categoryColor}`,
                    display: 'block'
                  }}>{category}</h2>
                  {Object.entries(subs).map(([subcategory, items]) => (
                    <div key={subcategory} style={{ marginLeft: '12px', marginBottom: '8px' }}>
                      <h3 style={{ fontSize: '16px', fontWeight: 'bold', color: '#1e293b', marginBottom: '6px', fontStyle: 'italic' }}>{subcategory}</h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginLeft: '12px' }}>
                        {items.map((item, index) => (
                          <p key={item.id} style={{ fontSize: '14px', margin: 0 }}>
                            {index + 1}. {item.name_en} – {item.name_ta} — {item.quantity} {item.unit}
                          </p>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
