import React, { useState, useEffect, useRef } from 'react';
import { supabase } from './supabaseClient';
import { 
  ShoppingBag, Search, Heart, ShoppingCart, User, Package, 
  MapPin, CheckCircle, ArrowLeft, Plus, Minus, Trash2, 
  Clock, ShieldCheck, PhoneCall, ChevronRight, AlertCircle, 
  Share2, LogOut, Check, Sparkles, Truck, QrCode, Camera, Lock, Key, Zap, Edit3, 
  ExternalLink, RefreshCw, XCircle, Menu, X, MessageCircle, Instagram, Facebook,
  ChevronDown, ChevronUp, ZoomIn, ZoomOut, CheckCircle2, ChevronRight as RightIcon,
  Home, Gift
} from 'lucide-react';

const isValidIndianMobile = (num) => {
  const clean = (num || '').replace(/\D/g, '');
  return /^[6-9]\d{9}$/.test(clean);
};

const getCustomerDeliveryDate = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + (Number(days) || 2));
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

// Meesho Style Circular Categories with Images
export const APP_CATEGORIES = [
  { id: 'All', name: 'All Categories', image: 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=150' },
  { id: 'Fashion', name: 'Men Fashion', image: 'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?w=150' },
  { id: 'Saree', name: 'Saree & Ethnic', image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=150' },
  { id: 'Footwear', name: 'Footwear', image: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=150' },
  { id: 'Groceries', name: 'Grocery & Oil', image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=150' },
  { id: 'Beauty', name: 'Beauty & Care', image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=150' },
  { id: 'Electronics', name: 'Electronics', image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=150' },
  { id: 'Kids', name: 'Kids Wear', image: 'https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?w=150' }
];

// Title & Description se Automatic Category Detection
export const getAutoCategory = (product) => {
  if (product?.category && product.category !== 'All') return product.category;
  const text = `${product?.title || ''} ${product?.description || ''}`.toLowerCase();
  if (/saree|kurti|lehenga|dupatta|suit|ethnic/i.test(text)) return 'Saree';
  if (/shirt|t-shirt|pant|jeans|trouser|kurta|men|brief/i.test(text)) return 'Fashion';
  if (/shoe|shoes|chappal|sandal|loafer|sneaker|flip flop|footwear/i.test(text)) return 'Footwear';
  if (/oil|hair oil|masala|atta|rice|dal|grocery|kaju|cashew|biscuit/i.test(text)) return 'Groceries';
  if (/cream|lotion|serum|lipstick|makeup|beauty|soap|shampoo/i.test(text)) return 'Beauty';
  if (/phone|mobile|charger|cable|earphone|headphone|watch|electronic/i.test(text)) return 'Electronics';
  if (/kid|baby|toy|bachhe/i.test(text)) return 'Kids';
  return 'Fashion';
};
export default function App() {
  const [screenStack, setScreenStack] = useState(['home']);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [checkoutProduct, setCheckoutProduct] = useState(null);
  const [lastBackPress, setLastBackPress] = useState(0);

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [showFullDetails, setShowFullDetails] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedItemPhoto, setSelectedItemPhoto] = useState(null);

  // Home Ads Promo Banner Slider States
  const [banners, setBanners] = useState([
    { id: 'b1', title: 'Barijan Super Mela', sub: 'Village doorstep delivery par 60% off', bg: 'from-red-800 via-rose-700 to-red-900', image_url: '' },
    { id: 'b2', title: 'Fresh Groceries & Fashion', sub: 'Direct lowest mandi price', bg: 'from-amber-700 via-orange-600 to-red-800', image_url: '' },
    { id: 'b3', title: 'Fast Doorstep COD', sub: 'Suraksha aur bharose ke sath', bg: 'from-slate-900 via-red-900 to-black', image_url: '' }
  ]);
  const [activeBannerIdx, setActiveBannerIdx] = useState(0);

  // Live Delivery Area (Districts & Blocks from Seller App)
  const [deliveryAreas, setDeliveryAreas] = useState([]);
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [selectedBlock, setSelectedBlock] = useState('');
    // Social Links Managed by Admin
  const [socialLinks, setSocialLinks] = useState({
    support_phone: '9204184716',
    whatsapp_url: 'https://wa.me/919204184716',
    facebook_url: 'https://facebook.com',
    instagram_url: 'https://instagram.com'
  });

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('bm_current_customer') || 'null');
    } catch (e) {
      return null;
    }
  });

  // BPIN Auth States
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authName, setAuthName] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [isPhoneLocked, setIsPhoneLocked] = useState(false);
  const [authPin, setAuthPin] = useState('');
  const [newBpin, setNewBpin] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Profile Address Form State (Synced automatically when currentUser changes)
  const [addressForm, setAddressForm] = useState({
    villageHouse: currentUser?.villageHouse || currentUser?.village || '',
    wardRoad: currentUser?.wardRoad || currentUser?.wardNo || '',
    panchayat: currentUser?.panchayat || '',
    postOffice: currentUser?.postOffice || '',
    block: currentUser?.block || '',
    district: currentUser?.district || '',
    pincode: currentUser?.pincode || ''
  });
  const [isEditingAddress, setIsEditingAddress] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setAddressForm({
        villageHouse: currentUser.villageHouse || currentUser.village || '',
        wardRoad: currentUser.wardRoad || currentUser.wardNo || '',
        panchayat: currentUser.panchayat || '',
        postOffice: currentUser.postOffice || '',
        block: currentUser.block || '',
        district: currentUser.district || '',
        pincode: currentUser.pincode || ''
      });
    }
  }, [currentUser]);

  // Profile Photo Cropper with Drag / Pan States
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [rawImageSrc, setRawImageSrc] = useState(null);
  const [zoomScale, setZoomScale] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const canvasRef = useRef(null);
    // Cart, Wishlist & Orders States
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('bm_cart') || '[]');
    } catch (e) {
      return [];
    }
  });

  const [wishlist, setWishlist] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('bm_wishlist') || '[]');
    } catch (e) {
      return [];
    }
  });

  const [myOrders, setMyOrders] = useState([]);
  const [activeOrderDetail, setActiveOrderDetail] = useState(null);
  const [orderConfirmedData, setOrderConfirmedData] = useState(null);

  // Checkout Extra States
  const [altPhone, setAltPhone] = useState('');
  const [customerLocation, setCustomerLocation] = useState(null);
  const [locLoading, setLocLoading] = useState(false);
  const [utrNumber, setUtrNumber] = useState('');
  const [paymentScreenshot, setPaymentScreenshot] = useState(null);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);

  // Return & Replacement Modal State
  const [selectedOrderForAction, setSelectedOrderForAction] = useState(null);
  const [actionType, setActionType] = useState('return');
  const [actionReason, setActionReason] = useState('');
  const [actionImage, setActionImage] = useState(null);
  const [refundMethod, setRefundMethod] = useState('upi');
  const [refundUpi, setRefundUpi] = useState('');
  const [bankDetails, setBankDetails] = useState({ accountNo: '', ifsc: '', holderName: '' });
  const [submittingAction, setSubmittingAction] = useState(false);

  const activeTab = screenStack[screenStack.length - 1] || 'home';

  const navigateTo = (screenName) => {
    setShowSearchSuggestions(false);
    setScreenStack(prev => [...prev, screenName]);
    window.history.pushState({ page: 'barijan', screen: screenName }, '');
  };

  // Clean Bottom Tab Switching (Prevents infinite stack buildup)
  const setActiveTab = (screenName) => {
    setShowSearchSuggestions(false);
    if (screenName === 'home') {
      setScreenStack(['home']);
    } else {
      setScreenStack(['home', screenName]);
    }
    window.history.pushState({ page: 'barijan', screen: screenName }, '');
  };
    const goBack = () => {
    if (orderConfirmedData) {
      setOrderConfirmedData(null);
      setScreenStack(['home']);
      return;
    }
    if (activeOrderDetail) {
      setActiveOrderDetail(null);
      return;
    }
    if (isCheckoutOpen) {
      const confirmLeave = window.confirm("⚠️ Kya aap order page se bahar jana chahte hain? Aapka order cancel ho jayega!");
      if (!confirmLeave) return;
      setIsCheckoutOpen(false);
      return;
    }
    if (screenStack.length > 1) {
      setScreenStack(prev => prev.slice(0, prev.length - 1));
    } else {
      setScreenStack(['home']);
    }
  };

  useEffect(() => {
    window.history.pushState({ page: 'barijan' }, '');

    const handlePopState = () => {
      if (orderConfirmedData) {
        setOrderConfirmedData(null);
        setScreenStack(['home']);
        window.history.pushState({ page: 'barijan' }, '');
        return;
      }
      if (activeOrderDetail) {
        setActiveOrderDetail(null);
        window.history.pushState({ page: 'barijan' }, '');
        return;
      }
      if (isCheckoutOpen) {
        if (!window.confirm("⚠️ Kya aap order process chhodna chahte hain?")) {
          window.history.pushState({ page: 'barijan' }, '');
          return;
        }
        setIsCheckoutOpen(false);
        window.history.pushState({ page: 'barijan' }, '');
        return;
      }
      if (cropModalOpen) {
        setCropModalOpen(false);
        window.history.pushState({ page: 'barijan' }, '');
        return;
      }
      if (isAuthOpen) {
        setIsAuthOpen(false);
        window.history.pushState({ page: 'barijan' }, '');
        return;
      }
      if (selectedOrderForAction) {
        setSelectedOrderForAction(null);
        window.history.pushState({ page: 'barijan' }, '');
        return;
      }
      if (selectedItemPhoto) {
        setSelectedItemPhoto(null);
        window.history.pushState({ page: 'barijan' }, '');
        return;
      }
      if (activeTab !== 'home') {
        setScreenStack(['home']);
        window.history.pushState({ page: 'barijan' }, '');
        return;
      }
      const now = Date.now();
      if (now - lastBackPress < 2500) {
        window.history.back();
      } else {
        setLastBackPress(now);
        alert("App band karne ke liye ek baar aur back button dabayein.");
        window.history.pushState({ page: 'barijan' }, '');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [activeTab, isCheckoutOpen, isAuthOpen, selectedOrderForAction, selectedItemPhoto, cropModalOpen, activeOrderDetail, orderConfirmedData, lastBackPress]);
    // Profile Photo Cropper Functions with Touch & Mouse Drag/Pan
  const handleProfilePhotoSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      setRawImageSrc(event.target.result);
      setZoomScale(1);
      setPanOffset({ x: 0, y: 0 });
      setCropModalOpen(true);
    };
    reader.readAsDataURL(file);
  };

  const drawCroppedAvatar = () => {
    if (!rawImageSrc || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const image = new Image();
    image.onload = () => {
      canvas.width = 300;
      canvas.height = 300;
      ctx.clearRect(0, 0, 300, 300);

      ctx.save();
      ctx.beginPath();
      ctx.arc(150, 150, 145, 0, Math.PI * 2, true);
      ctx.closePath();
      ctx.clip();

      const baseWidth = image.width;
      const baseHeight = image.height;
      const aspect = baseWidth / baseHeight;
      let drawW, drawH;
      if (aspect > 1) {
        drawH = 300 * zoomScale;
        drawW = drawH * aspect;
      } else {
        drawW = 300 * zoomScale;
        drawH = drawW / aspect;
      }
      const drawX = ((300 - drawW) / 2) + panOffset.x;
      const drawY = ((300 - drawH) / 2) + panOffset.y;

      ctx.drawImage(image, drawX, drawY, drawW, drawH);
      ctx.restore();
    };
    image.src = rawImageSrc;
  };

  useEffect(() => {
    if (cropModalOpen && rawImageSrc) {
      drawCroppedAvatar();
    }
  }, [cropModalOpen, rawImageSrc, zoomScale, panOffset]);

  const handleTouchStart = (e) => {
    const touch = e.touches[0];
    setIsDragging(true);
    dragStartRef.current = { x: touch.clientX - panOffset.x, y: touch.clientY - panOffset.y };
  };

  const handleTouchMove = (e) => {
    if (!isDragging) return;
    const touch = e.touches[0];
    setPanOffset({ x: touch.clientX - dragStartRef.current.x, y: touch.clientY - dragStartRef.current.y });
  };

  const handleTouchEnd = () => setIsDragging(false);

  const handleMouseDown = (e) => {
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX - panOffset.x, y: e.clientY - panOffset.y };
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    setPanOffset({ x: e.clientX - dragStartRef.current.x, y: e.clientY - dragStartRef.current.y });
  };

  const handleMouseUp = () => setIsDragging(false);

  const saveCroppedPhoto = async () => {
    if (!canvasRef.current || !currentUser) return;
    const croppedBase64 = canvasRef.current.toDataURL('image/jpeg', 0.85);
    const updatedUser = { ...currentUser, avatar: croppedBase64 };
    setCurrentUser(updatedUser);
    localStorage.setItem('bm_current_customer', JSON.stringify(updatedUser));

    const allUsers = JSON.parse(localStorage.getItem('bm_registered_users') || '[]');
    const idx = allUsers.findIndex(u => u.phone === currentUser.phone);
    if (idx !== -1) {
      allUsers[idx] = updatedUser;
    } else {
      allUsers.push(updatedUser);
    }
    localStorage.setItem('bm_registered_users', JSON.stringify(allUsers));

    // Sync Avatar to Supabase Database
    try {
      await supabase.from('customers').update({ avatar: croppedBase64 }).eq('phone', currentUser.phone);
    } catch (err) {}

    setCropModalOpen(false);
    alert("Profile photo saved!");
  };
    const handlePhoneBoxClick = async () => {
    if (isPhoneLocked) return;
    try {
      if (navigator.credentials && navigator.credentials.get) {
        const cred = await navigator.credentials.get({});
        if (cred && cred.id) {
          const clean = cred.id.replace(/\D/g, '').slice(-10);
          if (isValidIndianMobile(clean)) {
            setAuthPhone(clean);
            setIsPhoneLocked(true);
            return;
          }
        }
      }
    } catch (err) {
      console.log("SIM Hint not triggered, manual typing allowed.");
    }
  };

  const handleReturnPhotoUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (re) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 800;
        let w = img.width, h = img.height;
        if (w > h && w > maxDim) { h *= maxDim / w; w = maxDim; } 
        else if (h > maxDim) { w *= maxDim / h; h = maxDim; }
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d'); ctx.drawImage(img, 0, 0, w, h);
        setActionImage(canvas.toDataURL('image/jpeg', 0.65));
      };
      img.src = re.target.result;
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    localStorage.setItem('bm_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('bm_wishlist', JSON.stringify(wishlist));
  }, [wishlist]);

  const toggleWishlist = (product) => {
    setWishlist(prev => {
      const exists = prev.some(item => item.id === product.id);
      return exists ? prev.filter(item => item.id !== product.id) : [...prev, product];
    });
  };

  const handleUnlistWishlist = (productId) => {
    setWishlist(prev => prev.filter(item => item.id !== productId));
    alert("Product ko wishlist se unlist (remove) kar diya gaya!");
  };

  // Universal Function to open product details from Cart, Wishlist, or Orders
  const handleOpenProductDetail = (itemOrProd) => {
    const fullProd = products.find(p => p.id === itemOrProd.id) || itemOrProd;
    setSelectedProduct(fullProd);
    setActiveImageIndex(0);
    setSelectedSize(fullProd.sizes?.[0] || '');
    setSelectedColor(fullProd.colors?.[0] || '');
    setActiveOrderDetail(null);
    setShowSearchSuggestions(false);
    navigateTo('product-detail');
  };
    useEffect(() => {
    fetchCatalog();
    fetchAdminSettings();
    fetchDeliveryAreas();
    fetchAppBanners();
    if (currentUser?.phone) {
      fetchUserOrders(currentUser.phone);
      syncCustomerProfileFromDb(currentUser.phone);
    } else {
      setMyOrders([]);
    }

    const catalogChannel = supabase.channel('customer-catalog-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, fetchCatalog).subscribe();
    const ordersChannel = supabase.channel('customer-orders-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
        if (currentUser?.phone) fetchUserOrders(currentUser.phone);
      }).subscribe();
    const settingsChannel = supabase.channel('admin-settings-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'app_settings' }, fetchAdminSettings).subscribe();
    const areasChannel = supabase.channel('customer-areas-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'delivery_areas' }, fetchDeliveryAreas).subscribe();
    const bannersChannel = supabase.channel('customer-banners-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'app_banners' }, fetchAppBanners).subscribe();

    return () => {
      supabase.removeChannel(catalogChannel);
      supabase.removeChannel(ordersChannel);
      supabase.removeChannel(settingsChannel);
      supabase.removeChannel(areasChannel);
      supabase.removeChannel(bannersChannel);
    };
  }, [currentUser?.phone]);

  // Auto-Slide Top Banners
  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      setActiveBannerIdx(prev => (prev + 1) % banners.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [banners.length]);

  const syncCustomerProfileFromDb = async (phone) => {
    try {
      const { data } = await supabase.from('customers').select('*').eq('phone', phone).single();
      if (data) {
        const mapped = {
          name: data.name,
          phone: data.phone,
          bpin: data.bpin,
          villageHouse: data.village_house || '',
          wardRoad: data.ward_road || '',
          panchayat: data.panchayat || '',
          postOffice: data.post_office || '',
          block: data.block || '',
          district: data.district || '',
          pincode: data.pincode || '',
          avatar: data.avatar || null,
          village: data.village_house || '',
          wardNo: data.ward_road || ''
        };
        setCurrentUser(mapped);
        localStorage.setItem('bm_current_customer', JSON.stringify(mapped));
      }
    } catch (err) {}
  };

  const fetchAppBanners = async () => {
    try {
      const { data } = await supabase.from('app_banners').select('*').eq('is_active', true);
      if (data && data.length > 0) setBanners(data);
    } catch (err) {}
  };

  const fetchAdminSettings = async () => {
    try {
      const { data } = await supabase.from('app_settings').select('*').single();
      if (data) setSocialLinks(prev => ({ ...prev, ...data }));
    } catch (err) {}
  };

  const fetchDeliveryAreas = async () => {
    try {
      const { data } = await supabase.from('delivery_areas').select('*').order('district', { ascending: true });
      if (data) setDeliveryAreas(data);
    } catch (err) {}
  };

  const fetchCatalog = async () => {
    try {
      const { data, error } = await supabase.from('products').select('*').order('created_at', { ascending: false });
      if (!error && data) {
        setProducts(data);
        const validIds = new Set(data.map(p => p.id));
        setCart(prev => prev.filter(item => validIds.has(item.id)));
        setWishlist(prev => prev.filter(item => validIds.has(item.id)));
      }
    } catch (err) {} finally {
      setLoading(false);
    }
  };

  const fetchUserOrders = async (phone) => {
    try {
      const { data, error } = await supabase.from('orders').select('*').eq('customer_phone', phone).order('created_at', { ascending: false });
      if (!error && data) setMyOrders(data);
    } catch (err) {}
  };
    // Delivery Areas Logic
  const allowedDistricts = [...new Set(deliveryAreas.filter(a => a.is_active).map(a => a.district))];
  const allowedBlocksForDistrict = (districtName) => {
    return deliveryAreas.filter(a => a.district === districtName && a.is_active).map(a => a.block);
  };

  const isCustomerAddressDeliverable = () => {
    const userBlock = currentUser?.block;
    const userDistrict = currentUser?.district;
    if (!userBlock || !userDistrict) return true;
    const match = deliveryAreas.find(a => 
      a.district.toLowerCase() === userDistrict.toLowerCase() && 
      a.block.toLowerCase() === userBlock.toLowerCase()
    );
    return match ? match.is_active : true;
  };

  // SUPABASE + LOCALSTORAGE HYBRID CUSTOMER AUTHENTICATION
  const handleRegisterWithPin = async (e) => {
    e.preventDefault();
    const cleanPhone = authPhone.trim().replace(/\D/g, '');
    const cleanName = authName.trim().toUpperCase();

    if (!cleanName) return alert("Kripya apna Pura Naam darj karein!");
    if (!isValidIndianMobile(cleanPhone)) return alert("Galat Mobile Number! Number sirf 6, 7, 8 ya 9 se shuru hona chahiye aur 10 digit ka hona chahiye.");
    if (!/^\d{4}$/.test(authPin.trim())) return alert("Kripya 4-digit ka valid BPIN banayein (Jaise: 1234)!");

    setAuthLoading(true);
    try {
      // 1. Check in Supabase first
      const { data: existingDbUser } = await supabase.from('customers').select('*').eq('phone', cleanPhone).maybeSingle();
      if (existingDbUser) {
        setAuthLoading(false);
        return alert("Yeh mobile number pehle se registered hai! Kripya 'Login' karein ya PIN reset karein.");
      }

      const newUser = {
        name: cleanName,
        phone: cleanPhone,
        bpin: authPin.trim(),
        villageHouse: '',
        wardRoad: '',
        panchayat: '',
        postOffice: '',
        block: '',
        district: '',
        pincode: '',
        avatar: null,
        registered_at: new Date().toISOString()
      };

      // Save in Supabase
      await supabase.from('customers').upsert([{
        phone: cleanPhone,
        name: cleanName,
        bpin: authPin.trim(),
        village_house: '',
        ward_road: '',
        panchayat: '',
        post_office: '',
        block: '',
        district: '',
        pincode: '',
        avatar: null
      }]);

      // Save in LocalStorage for instant offline/hybrid access
      const allUsers = JSON.parse(localStorage.getItem('bm_registered_users') || '[]');
      const filtered = allUsers.filter(u => u.phone !== cleanPhone);
      filtered.push(newUser);
      localStorage.setItem('bm_registered_users', JSON.stringify(filtered));
      localStorage.setItem('bm_current_customer', JSON.stringify(newUser));

      setCurrentUser(newUser);
      setIsAuthOpen(false);
      setAuthPin('');
      setAuthPhone('');
      setAuthName('');
      setIsPhoneLocked(false);
      alert("Badhaai ho! Barijan Mart account safalta se ban gaya!");
    } catch (err) {
      alert("Error: " + err.message);
    } finally {
      setAuthLoading(false);
    }
  };
    const handleLoginWithPin = async (e) => {
    e.preventDefault();
    const cleanPhone = authPhone.trim().replace(/\D/g, '');
    if (!isValidIndianMobile(cleanPhone)) return alert("Kripya valid 10-digit mobile number darj karein!");
    if (!/^\d{4}$/.test(authPin.trim())) return alert("Kripya apna 4-digit BPIN enter karein!");

    setAuthLoading(true);
    try {
      // 1. Check in Supabase Database
      const { data: dbUser } = await supabase.from('customers').select('*').eq('phone', cleanPhone).maybeSingle();
      
      let matchedUser = null;
      if (dbUser) {
        matchedUser = {
          name: dbUser.name,
          phone: dbUser.phone,
          bpin: dbUser.bpin,
          villageHouse: dbUser.village_house || '',
          wardRoad: dbUser.ward_road || '',
          panchayat: dbUser.panchayat || '',
          postOffice: dbUser.post_office || '',
          block: dbUser.block || '',
          district: dbUser.district || '',
          pincode: dbUser.pincode || '',
          avatar: dbUser.avatar || null,
          village: dbUser.village_house || '',
          wardNo: dbUser.ward_road || ''
        };
      } else {
        // Fallback to LocalStorage if user registered before DB table
        const allUsers = JSON.parse(localStorage.getItem('bm_registered_users') || '[]');
        matchedUser = allUsers.find(u => u.phone === cleanPhone);
      }

      if (!matchedUser) {
        setAuthLoading(false);
        return alert("Yeh number registered nahi hai! Kripya pehle 'Naya Khata Banayein' par tap karein.");
      }

      if (matchedUser.bpin === authPin.trim()) {
        localStorage.setItem('bm_current_customer', JSON.stringify(matchedUser));
        setCurrentUser(matchedUser);
        setIsAuthOpen(false);
        setAuthPin('');
        setAuthPhone('');
        setIsPhoneLocked(false);
        alert("Swagat hai! Login safal raha.");
      } else {
        alert("Galat BPIN! Agar aap PIN bhool gaye hain toh 'Forgot BPIN' par click karein.");
      }
    } catch (err) {
      alert("Login Error: " + err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleForgotPinReset = async (e) => {
    e.preventDefault();
    const cleanPhone = authPhone.trim().replace(/\D/g, '');
    const cleanName = authName.trim().toUpperCase();

    if (!cleanName || !isValidIndianMobile(cleanPhone)) return alert("Kripya apna Registered Name aur Sahi Mobile Number darj karein!");
    if (!/^\d{4}$/.test(newBpin.trim())) return alert("Naya BPIN theek 4-digit ka hona chahiye!");

    setAuthLoading(true);
    try {
      const { data: dbUser } = await supabase.from('customers').select('*').eq('phone', cleanPhone).maybeSingle();
      const allUsers = JSON.parse(localStorage.getItem('bm_registered_users') || '[]');
      const localIdx = allUsers.findIndex(u => u.phone === cleanPhone);

      const targetName = dbUser ? dbUser.name.toUpperCase() : (localIdx !== -1 ? allUsers[localIdx].name.toUpperCase() : null);

      if (!targetName) {
        setAuthLoading(false);
        return alert("Yeh mobile number database mein nahi mila!");
      }
      if (targetName !== cleanName) {
        setAuthLoading(false);
        return alert("Registered Naam match nahi hua! Kripya vahi naam dalein jo khata banate waqt dala tha.");
      }

      // Update in Supabase
      if (dbUser) {
        await supabase.from('customers').update({ bpin: newBpin.trim() }).eq('phone', cleanPhone);
      }

      // Update in LocalStorage
      let updatedUserObj = null;
      if (localIdx !== -1) {
        allUsers[localIdx].bpin = newBpin.trim();
        updatedUserObj = allUsers[localIdx];
        localStorage.setItem('bm_registered_users', JSON.stringify(allUsers));
      } else if (dbUser) {
        updatedUserObj = {
          name: dbUser.name,
          phone: dbUser.phone,
          bpin: newBpin.trim(),
          villageHouse: dbUser.village_house || '',
          wardRoad: dbUser.ward_road || '',
          panchayat: dbUser.panchayat || '',
          block: dbUser.block || '',
          district: dbUser.district || '',
          pincode: dbUser.pincode || '',
          avatar: dbUser.avatar || null
        };
      }

      localStorage.setItem('bm_current_customer', JSON.stringify(updatedUserObj));
      setCurrentUser(updatedUserObj);
      setIsAuthOpen(false);
      setAuthPhone('');
      setAuthName('');
      setNewBpin('');
      setAuthPin('');
      setIsPhoneLocked(false);
      alert("Aapka naya BPIN set ho gaya aur Login successful!");
    } catch (err) {
      alert("Reset Error: " + err.message);
    } finally {
      setAuthLoading(false);
    }
  };
    const handleSaveProfileAddress = async (e) => {
    e.preventDefault();
    if (!addressForm.villageHouse || !addressForm.wardRoad || !addressForm.district || !addressForm.block || !addressForm.pincode) {
      return alert("Village/House, Ward/Road, District, Block aur Pincode bharna anivarya hai!");
    }

    const updated = {
      ...currentUser,
      ...addressForm,
      village: addressForm.villageHouse,
      wardNo: addressForm.wardRoad
    };
    setCurrentUser(updated);
    localStorage.setItem('bm_current_customer', JSON.stringify(updated));

    const allUsers = JSON.parse(localStorage.getItem('bm_registered_users') || '[]');
    const idx = allUsers.findIndex(u => u.phone === currentUser.phone);
    if (idx !== -1) {
      allUsers[idx] = updated;
      localStorage.setItem('bm_registered_users', JSON.stringify(allUsers));
    }

    // Save Address to Supabase Database
    try {
      await supabase.from('customers').upsert([{
        phone: currentUser.phone,
        name: currentUser.name,
        bpin: currentUser.bpin || '1234',
        village_house: addressForm.villageHouse,
        ward_road: addressForm.wardRoad,
        panchayat: addressForm.panchayat || '',
        post_office: addressForm.postOffice || '',
        block: addressForm.block,
        district: addressForm.district,
        pincode: addressForm.pincode,
        avatar: currentUser.avatar || null
      }]);
    } catch (err) {}

    setIsEditingAddress(false);
    alert("Delivery Address safalta se save ho gaya!");
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('bm_current_customer');
    setMyOrders([]);
  };

  const handleAllowLocation = () => {
    if (!navigator.geolocation) {
      setCustomerLocation({ note: "Manual / Default Location", timestamp: new Date().toISOString() });
      return;
    }
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCustomerLocation({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: `${Math.round(pos.coords.accuracy)}m`,
          mapsUrl: `https://www.google.com/maps?q=${pos.coords.latitude},${pos.coords.longitude}`,
          timestamp: new Date().toISOString()
        });
        setLocLoading(false);
      },
      () => {
        setLocLoading(false);
        setCustomerLocation({ note: "Manual Location Confirmed", timestamp: new Date().toISOString() });
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    );
  };

  const handleSlipUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (re) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 800;
        let w = img.width, h = img.height;
        if (w > h && w > maxDim) { h *= maxDim / w; w = maxDim; }
        else if (h > maxDim) { w *= maxDim / h; h = maxDim; }
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d'); ctx.drawImage(img, 0, 0, w, h);
        setPaymentScreenshot(canvas.toDataURL('image/jpeg', 0.65));
      };
      img.src = re.target.result;
    };
    reader.readAsDataURL(file);
  };

  const getMinQty = (prod) => Number(prod?.min_quantity || prod?.min_items || 1);

  const isFashionProduct = (prod) => {
    const cat = (prod?.category || getAutoCategory(prod) || '').toLowerCase();
    return cat.includes('fashion') || cat.includes('footwear') || cat.includes('saree') || cat.includes('kids') || cat.includes('kapde') || cat.includes('shoes');
  };
    const handleAddToCart = (prod) => {
    if (!currentUser) { setAuthMode('login'); setIsAuthOpen(true); return; }
    const minQ = getMinQty(prod);
    const hasSize = isFashionProduct(prod) && prod.sizes && prod.sizes.length > 0;
    const finalSize = hasSize ? (selectedSize || prod.sizes[0]) : null;
    const finalColor = (prod.colors && prod.colors.length > 0) ? (selectedColor || prod.colors[0]) : (prod.color || null);

    setCart(prev => {
      const idx = prev.findIndex(item => item.id === prod.id && item.size === finalSize && item.color === finalColor);
      if (idx > -1) {
        const copy = [...prev];
        copy[idx].quantity += 1;
        return copy;
      }
      return [...prev, { ...prod, size: finalSize, color: finalColor, quantity: minQ }];
    });
    alert("Item Cart mein joda gaya!");
  };

  const handleInitiateBuyNow = (prod) => {
    if (!currentUser) { setAuthMode('login'); setIsAuthOpen(true); return; }
    const minQ = getMinQty(prod);
    const hasSize = isFashionProduct(prod) && prod.sizes && prod.sizes.length > 0;
    const finalSize = hasSize ? (selectedSize || prod.sizes[0]) : null;
    const finalColor = (prod.colors && prod.colors.length > 0) ? (selectedColor || prod.colors[0]) : (prod.color || null);

    setCheckoutProduct({ ...prod, size: finalSize, color: finalColor, quantity: minQ });
    setIsCheckoutOpen(true);
  };

  // Fixed Cart Qty Update (Matches id, size AND color accurately)
  const updateCartQty = (id, size, color, change) => {
    setCart(prev => {
      return prev.map(item => {
        if (item.id === id && item.size === size && item.color === color) {
          const minQ = getMinQty(item);
          const newQty = item.quantity + change;
          if (newQty < minQ && change < 0) {
            alert("Aapko kam se kam minimum requirement jitna order karna hoga!");
            return null;
          }
          return newQty > 0 ? { ...item, quantity: newQty } : null;
        }
        return item;
      }).filter(Boolean);
    });
  };

  const getCheckoutItems = () => {
    if (checkoutProduct) {
      return [{ ...checkoutProduct, quantity: checkoutProduct.quantity || getMinQty(checkoutProduct) }];
    }
    return cart;
  };

  const totalProductAmount = getCheckoutItems().reduce((acc, it) => acc + (Number(it.price) * (it.quantity || 1)), 0);
  const totalDeliveryFee = getCheckoutItems().reduce((acc, it) => {
    const fee = (it.delivery_fee !== undefined && it.delivery_fee !== null && it.delivery_fee !== '') ? Number(it.delivery_fee) : 0;
    return acc + fee;
  }, 0);

  const primaryUpiId = getCheckoutItems()[0]?.upi_id || 'Barijanmart@upi';
  const upiPayUrl = `upi://pay?pa=${primaryUpiId}&pn=BarijanMart&am=${totalDeliveryFee}&cu=INR`;
    const handleExecuteOrder = async () => {
    if (!currentUser) { setAuthMode('login'); setIsAuthOpen(true); return; }
    
    if (!currentUser.villageHouse || !currentUser.wardRoad || !currentUser.district || !currentUser.block) {
      alert("Kripya profile mein jakar apna pura address aur block select karein!");
      setIsCheckoutOpen(false);
      setIsEditingAddress(true);
      navigateTo('profile');
      return;
    }

    if (!isCustomerAddressDeliverable()) {
      alert(`⚠️ Maaf kijiye, ${currentUser.block} block (${currentUser.district}) mein abhi delivery uplabdh nahi hai! Kripya apna address update karein.`);
      return;
    }

    if (totalDeliveryFee > 0 && !paymentScreenshot) {
      return alert("Advance Delivery Fee ka payment screenshot upload karna zaroori hai!");
    }
    if (altPhone.trim() && !isValidIndianMobile(altPhone.trim())) {
      return alert("Alternative phone number galat hai! Kripya valid 10-digit number dein.");
    }

    setIsSubmittingOrder(true);
    const newOrderId = 'BM' + Math.floor(100000 + Math.random() * 900000);
    const orderItems = getCheckoutItems();
    const dynamicEstDate = `By ${getCustomerDeliveryDate(orderItems[0]?.delivery_days || 2)}`;

    const formattedAddress = `House/Vill: ${currentUser.villageHouse}, Ward/Road: ${currentUser.wardRoad}, Panchayat: ${currentUser.panchayat || 'N/A'}, Block: ${currentUser.block}, Dist: ${currentUser.district} - ${currentUser.pincode}, Phone: ${currentUser.phone}` + (altPhone.trim() ? `, Alt: ${altPhone.trim()}` : '');

    const orderPayload = {
      id: newOrderId,
      customer_name: currentUser.name,
      customer_phone: currentUser.phone,
      alt_phone: altPhone.trim() || null,
      village: currentUser.villageHouse,
      avatar: currentUser.avatar || null,
      full_address: formattedAddress,
      items: orderItems,
      total_price: totalProductAmount,
      delivery_fee_paid: totalDeliveryFee,
      utr: utrNumber.trim() || null,
      screenshot: paymentScreenshot || null,
      location: customerLocation || { note: "Direct Customer Order", timestamp: new Date().toISOString() },
      status: 'Order Placed',
      estimated_delivery: dynamicEstDate
    };

    try {
      const { error } = await supabase.from('orders').insert([orderPayload]);
      if (error) {
        alert("Order error: " + error.message);
      } else {
        const record = { ...orderPayload, created_at: new Date().toISOString() };
        setMyOrders(prev => [record, ...prev]);
        if (!checkoutProduct) setCart([]);
        setCheckoutProduct(null);
        setIsCheckoutOpen(false);
        setUtrNumber('');
        setPaymentScreenshot(null);
        setCustomerLocation(null);
        setAltPhone('');

        // Full Screen Green Confirmation Screen Trigger
        setOrderConfirmedData(record);
      }
    } catch (e) {
      alert("Network Error: " + e.message);
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm("Kya aap sach mein yeh order cancel karna chahte hain?")) return;
    try {
      const { error } = await supabase.from('orders').update({ status: 'Cancel Approved' }).eq('id', orderId);
      if (error) throw error;
      setMyOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'Cancel Approved' } : o));
      if (activeOrderDetail && activeOrderDetail.id === orderId) {
        setActiveOrderDetail(prev => ({ ...prev, status: 'Cancel Approved' }));
      }
      alert("Aapka order Cancel ho chuka hai (Cancel Approved).");
    } catch (err) {
      alert("Order not cancelled: " + err.message);
    }
  };
    const handleActionSubmit = async (e) => {
    e.preventDefault();
    if (!actionReason.trim()) return alert("Kripya poora karan batayein!");
    if (!actionImage) return alert("Kripya product ki photo upload karein!");
    if (actionType === 'return') {
      if (refundMethod === 'upi' && !refundUpi.trim()) return alert("Kripya apna UPI Id ya Number darj karein!");
      if (refundMethod === 'bank' && (!bankDetails.accountNo || !bankDetails.ifsc || !bankDetails.holderName)) {
        return alert("Bank details ke sabhi boxes bharna anivarya hai!");
      }
    }

    setSubmittingAction(true);
    const returnPayload = {
      type: actionType === 'return' ? 'वापस करना है' : 'बदलना है',
      reason: actionReason.trim(),
      product_photo: actionImage,
      refund_method: actionType === 'return' ? refundMethod : null,
      refund_details: actionType === 'return' ? (refundMethod === 'upi' ? { upi: refundUpi.trim() } : bankDetails) : null,
      requested_at: new Date().toISOString()
    };

    try {
      const statusTitle = actionType === 'return' ? 'Return Requested' : 'Replacement Requested';
      const { error } = await supabase.from('orders').update({ status: statusTitle, return_info: returnPayload }).eq('id', selectedOrderForAction.id);
      if (error) throw error;

      setMyOrders(prev => prev.map(o => o.id === selectedOrderForAction.id ? { ...o, status: statusTitle, return_info: returnPayload } : o));
      if (activeOrderDetail && activeOrderDetail.id === selectedOrderForAction.id) {
        setActiveOrderDetail(prev => ({ ...prev, status: statusTitle, return_info: returnPayload }));
      }
      alert("Request safalta se bhej di gayi hai! BMart Admin iski janch karega.");
      setSelectedOrderForAction(null);
      setActionReason('');
      setActionImage(null);
      setRefundUpi('');
      setBankDetails({ accountNo: '', ifsc: '', holderName: '' });
    } catch (err) {
      alert("Request bhejne me error: " + err.message);
    } finally {
      setSubmittingAction(false);
    }
  };

  // Live Automatic Filter
  const filteredProducts = products.filter(p => {
    const detected = getAutoCategory(p);
    const matchCat = (selectedCategory === 'All') || (p.category === selectedCategory) || (detected === selectedCategory);
    const query = searchQuery.trim().toLowerCase();
    const matchSearch = !query || 
      p.title?.toLowerCase().includes(query) || 
      p.description?.toLowerCase().includes(query) ||
      detected.toLowerCase().includes(query);
    return matchCat && matchSearch;
  });

  const searchSuggestions = searchQuery.trim() ? products.filter(p => 
    p.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    getAutoCategory(p).toLowerCase().includes(searchQuery.toLowerCase())
  ).slice(0, 5) : [];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col max-w-md mx-auto shadow-2xl relative pb-24 overflow-x-hidden w-full font-sans">
      
      {/* 4-DIGIT BPIN AUTH MODAL (LOGIN / REGISTER / FORGOT PIN) */}
      {isAuthOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-sm rounded-3xl p-5 shadow-2xl relative">
            <button 
              type="button"
              onClick={() => { setIsAuthOpen(false); setIsPhoneLocked(false); }} 
              className="absolute top-4 right-4 p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 active:scale-90 transition"
            >
              <X size={18} />
            </button>

            <div className="text-center mb-4">
              <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-700 mx-auto flex items-center justify-center mb-2 shadow-xs font-black text-xl">
                B
              </div>
              <h3 className="font-black text-base text-slate-900">
                {authMode === 'login' ? 'Barijan Mart Login' : authMode === 'register' ? 'Naya Khata Banayein' : 'BPIN Reset Karein'}
              </h3>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                {authMode === 'login' ? 'Apne 10-digit mobile aur 4-digit BPIN se login karein' : authMode === 'register' ? 'Doorstep delivery ke liye register karein' : 'Registered details verify karke naya BPIN banayein'}
              </p>
            </div>

            {authMode === 'login' && (
              <form onSubmit={handleLoginWithPin} className="flex flex-col gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Mobile Number *</label>
                  <input 
                    type="tel"
                    maxLength={10}
                    placeholder="10-digit Mobile Number"
                    value={authPhone}
                    onClick={handlePhoneBoxClick}
                    onChange={e => setAuthPhone(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-3.5 py-2.5 text-xs font-semibold border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-red-400 bg-white"
                    required
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">4-Digit BPIN *</label>
                  <input 
                    type="password"
                    maxLength={4}
                    placeholder="••••"
                    value={authPin}
                    onChange={e => setAuthPin(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-3.5 py-2.5 text-center tracking-[0.5em] text-base font-black border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-red-400 bg-white"
                    required
                  />
                </div>
                <button type="submit" disabled={authLoading} className="w-full py-3 bg-red-700 hover:bg-red-800 text-white font-black text-xs rounded-xl shadow-lg active:scale-95 transition mt-1">
                  {authLoading ? 'Verifying...' : 'Login Karein'}
                </button>
                <div className="flex justify-between items-center text-[11px] pt-2 border-t border-slate-100 font-bold">
                  <button type="button" onClick={() => { setAuthMode('register'); setAuthPin(''); }} className="text-red-700 hover:underline">Naya Khata Banayein</button>
                  <button type="button" onClick={() => { setAuthMode('forgot'); setAuthPin(''); }} className="text-slate-500 hover:underline">Forgot BPIN?</button>
                </div>
              </form>
            )}

            {authMode === 'register' && (
              <form onSubmit={handleRegisterWithPin} className="flex flex-col gap-2.5">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Aapka Pura Naam *</label>
                  <input type="text" placeholder="Full Name" value={authName} onChange={e => setAuthName(e.target.value)} className="w-full px-3.5 py-2 text-xs font-semibold border border-slate-300 rounded-xl bg-white" required />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Mobile Number *</label>
                  <input type="tel" maxLength={10} placeholder="10-digit Mobile Number" value={authPhone} onClick={handlePhoneBoxClick} onChange={e => setAuthPhone(e.target.value.replace(/\D/g, ''))} className="w-full px-3.5 py-2 text-xs font-semibold border border-slate-300 rounded-xl bg-white" required />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Naya 4-Digit BPIN Banayein *</label>
                  <input type="password" maxLength={4} placeholder="•••• (Jaise: 1234)" value={authPin} onChange={e => setAuthPin(e.target.value.replace(/\D/g, ''))} className="w-full px-3.5 py-2 text-center tracking-[0.5em] text-base font-black border border-slate-300 rounded-xl bg-white" required />
                </div>
                <button type="submit" disabled={authLoading} className="w-full py-3 bg-red-700 hover:bg-red-800 text-white font-black text-xs rounded-xl shadow-lg active:scale-95 transition mt-1">
                  {authLoading ? 'Creating Account...' : 'Khata Banayein (Register)'}
                </button>
                <div className="text-center pt-2 border-t border-slate-100">
                  <button type="button" onClick={() => { setAuthMode('login'); setAuthPin(''); }} className="text-[11px] font-bold text-red-700 hover:underline">Pehle se account hai? Login karein</button>
                </div>
              </form>
            )}

            {authMode === 'forgot' && (
              <form onSubmit={handleForgotPinReset} className="flex flex-col gap-2.5">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Registered Pura Naam *</label>
                  <input type="text" placeholder="Registered Name" value={authName} onChange={e => setAuthName(e.target.value)} className="w-full px-3.5 py-2 text-xs font-semibold border border-slate-300 rounded-xl bg-white" required />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Registered Mobile Number *</label>
                  <input type="tel" maxLength={10} placeholder="10-digit Mobile Number" value={authPhone} onChange={e => setAuthPhone(e.target.value.replace(/\D/g, ''))} className="w-full px-3.5 py-2 text-xs font-semibold border border-slate-300 rounded-xl bg-white" required />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Naya 4-Digit BPIN *</label>
                  <input type="password" maxLength={4} placeholder="••••" value={newBpin} onChange={e => setNewBpin(e.target.value.replace(/\D/g, ''))} className="w-full px-3.5 py-2 text-center tracking-[0.5em] text-base font-black border border-slate-300 rounded-xl bg-white" required />
                </div>
                <button type="submit" disabled={authLoading} className="w-full py-3 bg-red-700 hover:bg-red-800 text-white font-black text-xs rounded-xl shadow-lg active:scale-95 transition mt-1">
                  {authLoading ? 'Updating...' : 'Naya BPIN Set Karein'}
                </button>
                <div className="text-center pt-2 border-t border-slate-100">
                  <button type="button" onClick={() => { setAuthMode('login'); setNewBpin(''); }} className="text-[11px] font-bold text-slate-600 hover:underline">Wapas Login par jayein</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
            {/* FULL SCREEN GREEN ORDER CONFIRMED SCREEN */}
      {orderConfirmedData && (
        <div className="fixed inset-0 z-50 bg-white flex flex-col justify-between p-6 animate-in fade-in zoom-in-95 duration-200">
          <div className="my-auto flex flex-col items-center text-center">
            <div className="w-24 h-24 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-6 shadow-xl ring-8 ring-emerald-50">
              <CheckCircle2 size={54} className="stroke-[2.5]" />
            </div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Order Confirmed!</h2>
            <p className="text-xs text-slate-500 font-bold mt-1">Aapka order safalta se book ho gaya hai.</p>
            
            <div className="w-full max-w-xs mt-6 p-4 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col gap-2.5 text-xs text-left">
              <div className="flex justify-between border-b pb-2">
                <span className="text-slate-500">Order ID:</span>
                <span className="font-mono font-black text-slate-900">#{orderConfirmedData.id}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-slate-500">Delivery By:</span>
                <span className="font-black text-emerald-700">{orderConfirmedData.estimated_delivery}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">COD Due:</span>
                <span className="font-black text-slate-900">₹{orderConfirmedData.total_price}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 pb-4">
            <button 
              onClick={() => { setOrderConfirmedData(null); setActiveTab('orders'); }}
              className="w-full py-3.5 bg-red-700 text-white font-extrabold text-xs rounded-2xl shadow-lg active:scale-95 transition"
            >
              Mere Orders Dekhein
            </button>
            <button 
              onClick={() => { setOrderConfirmedData(null); setActiveTab('home'); }}
              className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-2xl active:scale-95 transition"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      )}

      {/* PROFILE PHOTO CROP MODAL WITH TOUCH DRAG & PAN */}
      {cropModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-xs rounded-3xl p-5 shadow-2xl flex flex-col items-center gap-3">
            <h3 className="font-black text-sm text-slate-900">Profile Photo Adjust & Crop</h3>
            <p className="text-[10px] text-slate-500 text-center">
              Ungli se photo ko upar-neeche ya aage-peeche drag karke face center karein
            </p>
            
            <div 
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              className="w-52 h-52 rounded-full border-4 border-red-600 overflow-hidden bg-slate-100 flex items-center justify-center relative shadow-inner cursor-grab active:cursor-grabbing touch-none select-none"
            >
              <canvas ref={canvasRef} className="w-full h-full pointer-events-none" />
            </div>

            <div className="w-full flex items-center gap-2 mt-2 px-2">
              <ZoomOut size={16} className="text-slate-500" />
              <input 
                type="range" min="0.8" max="2.5" step="0.05" 
                value={zoomScale} 
                onChange={e => setZoomScale(parseFloat(e.target.value))} 
                className="w-full accent-red-700 cursor-pointer"
              />
              <ZoomIn size={16} className="text-slate-500" />
            </div>

            <div className="w-full flex gap-2 mt-2">
              <button onClick={() => setCropModalOpen(false)} className="flex-1 py-2 bg-slate-100 text-slate-600 rounded-xl font-bold text-xs">Cancel</button>
              <button onClick={saveCroppedPhoto} className="flex-1 py-2 bg-red-700 text-white rounded-xl font-bold text-xs shadow">Crop & Save</button>
            </div>
          </div>
        </div>
      )}

      {/* FULL PHOTO ZOOM MODAL */}
      {selectedItemPhoto && (
        <div className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4" onClick={() => setSelectedItemPhoto(null)}>
          <button onClick={() => setSelectedItemPhoto(null)} className="absolute top-4 right-4 text-white p-2 bg-white/20 rounded-full"><X size={20} /></button>
          <img src={selectedItemPhoto} alt="Product Zoom" className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-2xl" />
        </div>
      )}
            {/* DEDICATED FULL-SCREEN ORDER DETAILS & TRACKING PAGE */}
      {activeOrderDetail && (() => {
        const orderItems = Array.isArray(activeOrderDetail.items) ? activeOrderDetail.items : [];
        const firstItem = orderItems[0] || {};
        
        const allowedCancelHours = Number(firstItem.cancel_hours ?? 12);
        const allowedReturnDays = Number(firstItem.return_days ?? 7);

        const orderCreatedAt = new Date(activeOrderDetail.created_at).getTime();
        const hoursPassed = (Date.now() - orderCreatedAt) / (1000 * 60 * 60);
        const isCancelable = (activeOrderDetail.status === 'Order Placed') && (allowedCancelHours > 0) && (hoursPassed <= allowedCancelHours);

        const deliveredAt = activeOrderDetail.status_time ? new Date(activeOrderDetail.status_time).getTime() : orderCreatedAt;
        const daysPassedSinceDelivery = (Date.now() - deliveredAt) / (1000 * 60 * 60 * 24);
        const isReturnable = (activeOrderDetail.status === 'Delivered') && (allowedReturnDays > 0) && (daysPassedSinceDelivery <= allowedReturnDays);

        return (
          <div className="fixed inset-0 z-50 bg-slate-50 flex flex-col justify-between overflow-y-auto pb-6 animate-in slide-in-from-right duration-200">
            <div className="bg-white p-4 sticky top-0 z-10 border-b border-slate-200 shadow-xs flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <button 
                  onClick={() => setActiveOrderDetail(null)} 
                  className="p-2 bg-slate-100 hover:bg-slate-200 rounded-xl active:scale-90 transition text-slate-700"
                >
                  <ArrowLeft size={16} />
                </button>
                <div>
                  <h3 className="font-black text-sm text-slate-900 leading-none">Order Details</h3>
                  <p className="text-[10px] text-slate-500 font-mono mt-1">ID: #{activeOrderDetail.id}</p>
                </div>
              </div>
              <span className={"text-[10px] font-black px-2.5 py-1 rounded-full " + (
                activeOrderDetail.status === 'Cancel Approved' || activeOrderDetail.status === 'Cancelled' ? 'bg-rose-100 text-rose-700' :
                activeOrderDetail.status === 'Delivered' ? 'bg-emerald-100 text-emerald-700' :
                activeOrderDetail.status && activeOrderDetail.status.includes('Requested') ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
              )}>
                {activeOrderDetail.status || 'Order Placed'}
              </span>
            </div>

            <div className="p-3.5 flex flex-col gap-3.5 flex-1">
              {/* 1. LIVE DELIVERY STEP TRACKING TIMELINE */}
              <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-xs font-black text-slate-900">Live Delivery Status</h4>
                  <span className="text-[10px] text-slate-400 font-medium">
                    {new Date(activeOrderDetail.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                  </span>
                </div>

                <div className="flex items-center justify-between relative px-2">
                  {['Order Placed', 'Processing', 'Shipped', 'Delivered'].map((step, idx) => {
                    const currentStatus = activeOrderDetail.status || 'Order Placed';
                    const stepsArray = ['Order Placed', 'Processing', 'Shipped', 'Delivered'];
                    const isDone = stepsArray.indexOf(currentStatus) >= idx;
                    const isCancelled = currentStatus.includes('Cancel');

                    return (
                      <div key={idx} className="flex flex-col items-center z-10">
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs transition ${
                          isCancelled ? 'bg-rose-100 text-rose-700' : 
                          isDone ? 'bg-emerald-600 text-white shadow-sm ring-4 ring-emerald-50' : 
                          'bg-slate-100 text-slate-400'
                        }`}>
                          {isDone ? '✓' : idx + 1}
                        </div>
                        <span className={`text-[9px] font-bold mt-1.5 text-center max-w-[65px] ${isDone ? 'text-slate-900' : 'text-slate-400'}`}>
                          {step}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {activeOrderDetail.status_msg && (
                  <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-2xl text-xs text-blue-900">
                    <span className="font-black flex items-center gap-1"><Sparkles size={13} className="text-blue-600" /> BMart Store Note:</span>
                    <p className="mt-1 text-[11px] leading-relaxed">{activeOrderDetail.status_msg}</p>
                  </div>
                )}
              </div>

              {/* 2. ORDER ITEMS - TEXT CLICKABLE TO PRODUCT DETAIL PAGE */}
              <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs flex flex-col gap-3">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Ordered Products ({orderItems.length}):
                </span>

                {orderItems.map((it, idx) => (
                  <div key={idx} className="flex items-center gap-3 p-2.5 bg-slate-50/80 rounded-2xl border border-slate-100">
                    <img 
                      src={it.images?.[0] || 'https://via.placeholder.com/80'} 
                      alt={it.title}
                      onClick={() => setSelectedItemPhoto(it.images?.[0] || 'https://via.placeholder.com/80')}
                      className="w-14 h-14 rounded-xl object-contain bg-white border border-slate-200 cursor-pointer active:scale-95 transition"
                    />

                    <div 
                      onClick={() => handleOpenProductDetail(it)} 
                      className="flex-1 min-w-0 cursor-pointer group"
                    >
                      <h5 className="font-bold text-xs text-slate-900 truncate group-hover:text-red-700 flex items-center gap-1 transition">
                        {it.title} <RightIcon size={12} className="text-slate-400 group-hover:text-red-700" />
                      </h5>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        {it.size ? `Size: ${it.size} | ` : ''}{it.color ? `Color: ${it.color} | ` : ''}Qty: {it.quantity || 1}
                      </p>
                      <span className="text-xs font-black text-red-700">₹{it.price * (it.quantity || 1)}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* 3. DELIVERY ADDRESS & PAYMENT */}
              <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs flex flex-col gap-1.5 text-xs">
                <span className="font-black text-slate-900 flex items-center gap-1.5">
                  <MapPin size={14} className="text-red-700" /> Delivery Address
                </span>
                <p className="font-bold text-slate-800 mt-1">{activeOrderDetail.customer_name} (📞 {activeOrderDetail.customer_phone})</p>
                <p className="text-slate-600 leading-relaxed text-[11px]">{activeOrderDetail.full_address}</p>
              </div>

              <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs text-xs flex flex-col gap-2">
                <span className="font-black text-slate-900">Price Details</span>
                <div className="flex justify-between text-slate-600 text-[11px]">
                  <span>Product Amount (COD):</span>
                  <b className="text-slate-900">₹{activeOrderDetail.total_price || 0}</b>
                </div>
                <div className="flex justify-between text-slate-600 text-[11px]">
                  <span>Advance Delivery Fee:</span>
                  <b className="text-emerald-700">✓ ₹{activeOrderDetail.delivery_fee_paid || 0} Paid</b>
                </div>
                <div className="border-t pt-2 flex justify-between font-black text-xs text-slate-900">
                  <span>Cash on Delivery Due:</span>
                  <span className="text-red-700 text-sm">₹{activeOrderDetail.total_price || 0}</span>
                </div>
              </div>

              {/* 4. BOTTOM ACTION BUTTONS: CANCEL / RETURN / REPLACE */}
              <div className="mt-2 flex flex-col gap-2">
                {isCancelable && (
                  <button
                    onClick={() => handleCancelOrder(activeOrderDetail.id)}
                    className="w-full py-3 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-black text-xs rounded-2xl flex items-center justify-center gap-1.5 active:scale-95 transition"
                  >
                    <XCircle size={15} /> Cancel Order ({Math.ceil(allowedCancelHours - hoursPassed)} Hours Left)
                  </button>
                )}

                {isReturnable && !(activeOrderDetail.status && activeOrderDetail.status.includes('Requested')) && (
                  <button
                    onClick={() => { setSelectedOrderForAction(activeOrderDetail); setActionType('return'); }}
                    className="w-full py-3 bg-slate-900 hover:bg-black text-white font-black text-xs rounded-2xl flex items-center justify-center gap-1.5 active:scale-95 shadow-md transition"
                  >
                    <RefreshCw size={15} /> Return / Replace Order ({Math.ceil(allowedReturnDays - daysPassedSinceDelivery)} Days Left)
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}
            {/* RETURN & REPLACEMENT MODAL */}
      {selectedOrderForAction && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="flex justify-between items-center border-b pb-3 mb-3">
              <h3 className="font-black text-sm text-slate-900">
                {actionType === 'return' ? 'Order Wapas (Return) Karein' : 'Product Badlein (Replace)'}
              </h3>
              <button onClick={() => setSelectedOrderForAction(null)} className="text-slate-400 font-black text-sm">✕</button>
            </div>

            <form onSubmit={handleActionSubmit} className="flex flex-col gap-3">
              <div className="flex gap-2">
                <button type="button" onClick={() => setActionType('return')} className={`flex-1 py-2 text-xs font-black rounded-xl border transition ${actionType === 'return' ? 'bg-red-700 text-white border-red-700' : 'bg-slate-100 text-slate-700'}`}>Return (Paisa Wapas)</button>
                <button type="button" onClick={() => setActionType('replace')} className={`flex-1 py-2 text-xs font-black rounded-xl border transition ${actionType === 'replace' ? 'bg-red-700 text-white border-red-700' : 'bg-slate-100 text-slate-700'}`}>Replace (Dusra Piece)</button>
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">Karan (Reason) batayein *:</label>
                <textarea rows={2} required placeholder="Jaise: Size chhota/bada hai ya koi defect hai..." value={actionReason} onChange={e => setActionReason(e.target.value)} className="w-full p-2.5 text-xs border border-slate-300 rounded-xl" />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">Product ki Photo upload karein *:</label>
                <input type="file" accept="image/*" required onChange={handleReturnPhotoUpload} className="text-xs" />
                {actionImage && <img src={actionImage} alt="preview" className="w-16 h-16 object-contain rounded-lg border mt-2" />}
              </div>
              {actionType === 'return' && (
                <div className="p-3 bg-red-50/60 rounded-2xl border border-red-100 flex flex-col gap-2">
                  <span className="font-black text-xs text-red-900">Refund Kahan Chahiye?</span>
                  <div className="flex gap-4 text-xs font-bold text-slate-700">
                    <label className="flex items-center gap-1.5"><input type="radio" name="refMethod" value="upi" checked={refundMethod === 'upi'} onChange={() => setRefundMethod('upi')} /> UPI</label>
                    <label className="flex items-center gap-1.5"><input type="radio" name="refMethod" value="bank" checked={refundMethod === 'bank'} onChange={() => setRefundMethod('bank')} /> Bank Khata</label>
                  </div>
                  {refundMethod === 'upi' ? (
                    <input type="text" placeholder="Apna UPI ID darj karein" value={refundUpi} onChange={e => setRefundUpi(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white" />
                  ) : (
                    <div className="flex flex-col gap-1.5">
                      <input type="text" placeholder="Account Number" value={bankDetails.accountNo} onChange={e => setBankDetails({ ...bankDetails, accountNo: e.target.value })} className="w-full px-3 py-1.5 text-xs border rounded-xl bg-white" />
                      <input type="text" placeholder="IFSC Code" value={bankDetails.ifsc} onChange={e => setBankDetails({ ...bankDetails, ifsc: e.target.value })} className="w-full px-3 py-1.5 text-xs border rounded-xl bg-white" />
                      <input type="text" placeholder="Account Holder Name" value={bankDetails.holderName} onChange={e => setBankDetails({ ...bankDetails, holderName: e.target.value })} className="w-full px-3 py-1.5 text-xs border rounded-xl bg-white" />
                    </div>
                  )}
                </div>
              )}
              <button type="submit" disabled={submittingAction} className="w-full py-3 bg-red-700 hover:bg-red-800 text-white font-black text-xs rounded-xl shadow-lg mt-1">
                {submittingAction ? 'Bheja ja raha hai...' : 'Request Confirm Karein'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 3-LINES SIDE DRAWER MENU */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex backdrop-blur-xs">
          <div className="w-72 bg-white h-full shadow-2xl p-5 flex flex-col justify-between animate-in slide-in-from-left duration-200">
            <div>
              <div className="flex justify-between items-center border-b pb-3 mb-4">
                <h2 className="font-black text-base text-red-700 tracking-tight">Barijan Mart Menu</h2>
                <button onClick={() => setIsDrawerOpen(false)} className="p-1 rounded-full bg-slate-100 text-slate-500"><X size={18} /></button>
              </div>
              {currentUser && (
                <div className="p-3 bg-red-50 rounded-2xl mb-4 border border-red-100">
                  <p className="font-bold text-xs text-slate-800">{currentUser.name}</p>
                  <p className="text-[11px] text-slate-500">📞 {currentUser.phone}</p>
                  <p className="text-[10px] text-red-700 font-semibold mt-1">🏡 {currentUser.villageHouse || currentUser.village || 'Address pending in profile'}</p>
                </div>
              )}
              <div className="flex flex-col gap-2">
                <button onClick={() => { setActiveTab('home'); setIsDrawerOpen(false); }} className="text-left py-2 px-3 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700">🏠 Home Page</button>
                <button onClick={() => { setActiveTab('orders'); setIsDrawerOpen(false); }} className="text-left py-2 px-3 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700">📦 Mere Orders</button>
                <button onClick={() => { setActiveTab('gift-card'); setIsDrawerOpen(false); }} className="text-left py-2 px-3 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700">🎁 Gift Card & Offers</button>
                <button onClick={() => { setActiveTab('profile'); setIsDrawerOpen(false); }} className="text-left py-2 px-3 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700">📍 Manage Delivery Address</button>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100">
                <p className="text-[11px] font-black text-slate-800 mb-2">Customer Service & Socials</p>
                <div className="flex flex-col gap-2">
                  <a href={"tel:" + socialLinks.support_phone} className="flex items-center gap-2 p-2 bg-slate-50 rounded-xl text-xs font-bold text-slate-700"><PhoneCall size={14} className="text-red-700" /><span>Call Care: {socialLinks.support_phone}</span></a>
                  <a href={socialLinks.whatsapp_url} target="_blank" rel="noreferrer" className="flex items-center gap-2 p-2 bg-emerald-50 rounded-xl text-xs font-bold text-emerald-800"><MessageCircle size={15} className="text-emerald-600" /><span>WhatsApp Support</span></a>
                  <a href={socialLinks.facebook_url} target="_blank" rel="noreferrer" className="flex items-center gap-2 p-2 bg-blue-50 rounded-xl text-xs font-bold text-blue-800"><Facebook size={15} className="text-blue-600" /><span>Facebook Page</span></a>
                  <a href={socialLinks.instagram_url} target="_blank" rel="noreferrer" className="flex items-center gap-2 p-2 bg-pink-50 rounded-xl text-xs font-bold text-pink-800"><Instagram size={15} className="text-pink-600" /><span>Instagram Profile</span></a>
                </div>
              </div>
            </div>
            <div className="text-[10px] text-slate-400 text-center border-t pt-3">Barijan Mart v2.6 • Direct Rural Doorstep</div>
          </div>
        </div>
      )}

      {/* MAIN STICKY HEADER */}
      <header className="bg-gradient-to-r from-red-800 via-rose-700 to-red-800 text-white p-4 sticky top-0 z-30 shadow-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <button onClick={() => setIsDrawerOpen(true)} className="p-2 bg-white/10 hover:bg-white/20 rounded-xl active:scale-95 transition">
              <Menu size={22} className="stroke-[2.5]" />
            </button>
            <div>
              <h1 className="text-xl font-black tracking-tight leading-none text-white drop-shadow-sm">Barijan Mart</h1>
              <p className="text-[11px] text-red-100 font-bold mt-1 flex items-center gap-1">
                📍 {currentUser?.villageHouse || currentUser?.village || 'Direct Village Doorstep'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => { if (!currentUser) { setAuthMode('login'); setIsAuthOpen(true); } else setActiveTab('wishlist'); }} className="p-2 bg-white/10 hover:bg-white/20 active:scale-95 rounded-full relative transition shadow-sm">
              <Heart size={18} className={wishlist.length > 0 ? "fill-white text-white" : "text-white"} />
              {wishlist.length > 0 && <span className="absolute -top-1 -right-1 bg-yellow-400 text-slate-900 text-[9px] w-4 h-4 rounded-full flex items-center justify-center font-black shadow">{wishlist.length}</span>}
            </button>
          </div>
        </div>

        {/* SEARCH BAR WITH AUTO-DISMISS SUGGESTIONS */}
        <div className="mt-3 relative">
          <Search className="absolute left-3.5 top-2.5 text-slate-400" size={16} />
          <input 
            type="text" 
            placeholder="Search groceries, clothing, trending items..." 
            value={searchQuery}
            onFocus={() => setShowSearchSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSearchSuggestions(false), 200)}
            onChange={(e) => { setSearchQuery(e.target.value); setShowSearchSuggestions(true); }}
            className="w-full pl-10 pr-8 py-2.5 bg-white rounded-2xl text-xs font-semibold text-slate-900 shadow-inner outline-none placeholder-slate-400 focus:ring-2 focus:ring-red-400 transition"
          />
          {searchQuery && (
            <button onClick={() => { setSearchQuery(''); setShowSearchSuggestions(false); }} className="absolute right-3 top-3 text-slate-400"><X size={14} /></button>
          )}

          {showSearchSuggestions && searchQuery.trim().length > 0 && searchSuggestions.length > 0 && (
            <div className="absolute top-11 left-0 right-0 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden divide-y divide-slate-100">
              {searchSuggestions.map((sug) => (
                <div 
                  key={sug.id}
                  onMouseDown={() => handleOpenProductDetail(sug)}
                  onClick={() => handleOpenProductDetail(sug)}
                  className="p-2.5 flex items-center gap-2.5 hover:bg-slate-50 cursor-pointer active:bg-slate-100 transition"
                >
                  <img src={sug.images?.[0] || 'https://via.placeholder.com/40'} alt={sug.title} className="w-9 h-9 rounded-lg object-contain bg-slate-100 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{sug.title}</p>
                    <p className="text-[10px] text-red-700 font-black">₹{sug.price}</p>
                  </div>
                  <RightIcon size={12} className="text-slate-400" />
                </div>
              ))}
            </div>
          )}
        </div>
      </header>
            <main className="p-3.5 flex-1" onClick={() => showSearchSuggestions && setShowSearchSuggestions(false)}>
        {/* PRODUCT DETAIL SCREEN */}
        {activeTab === 'product-detail' && selectedProduct && (() => {
          const currentCategory = getAutoCategory(selectedProduct);
          const similarItems = products.filter(p => 
            p.id !== selectedProduct.id && 
            (p.category === currentCategory || getAutoCategory(p) === currentCategory)
          ).slice(0, 6);

          return (
            <div className="bg-white rounded-3xl p-4 shadow-sm border border-slate-200">
              <button 
                onClick={() => setActiveTab('home')} 
                className="mb-3 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl flex items-center gap-1 active:scale-95 transition"
              >
                <ArrowLeft size={14} /> Back to Products
              </button>

              {/* MULTI-PHOTO SWIPER & THUMBNAILS */}
              <div className="w-full bg-slate-50 rounded-2xl overflow-hidden flex flex-col items-center justify-center border border-slate-200 p-2">
                <img 
                  src={selectedProduct.images?.[activeImageIndex] || selectedProduct.images?.[0] || 'https://via.placeholder.com/300'} 
                  alt={selectedProduct.title} 
                  className="w-full max-h-[380px] object-contain rounded-xl transition duration-200 cursor-zoom-in" 
                  onClick={() => setSelectedItemPhoto(selectedProduct.images?.[activeImageIndex] || selectedProduct.images?.[0])}
                />
                {selectedProduct.images && selectedProduct.images.length > 1 && (
                  <div className="flex gap-2 mt-3 overflow-x-auto pb-1 max-w-full">
                    {selectedProduct.images.map((img, idx) => (
                      <img 
                        key={idx} 
                        src={img} 
                        onClick={() => setActiveImageIndex(idx)}
                        className={`w-12 h-12 rounded-lg object-contain bg-white border-2 cursor-pointer transition ${activeImageIndex === idx ? 'border-red-700 shadow-sm' : 'border-slate-200 opacity-60'}`}
                        alt="thumb" 
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-4">
                <h2 className="font-black text-lg text-slate-900 leading-snug">{selectedProduct.title}</h2>
                
                {/* COLOR SELECTION */}
                {selectedProduct.colors && selectedProduct.colors.length > 0 && (
                  <div className="mt-3">
                    <span className="text-xs font-bold text-slate-800 block mb-1.5">Color: <b className="text-red-700">{selectedColor || selectedProduct.colors[0]}</b></span>
                    <div className="flex flex-wrap gap-2">
                      {selectedProduct.colors.map((c, i) => (
                        <button 
                          key={i} 
                          onClick={() => setSelectedColor(c)}
                          className={`px-3 py-1 text-xs font-bold rounded-xl border transition ${selectedColor === c ? 'bg-slate-900 text-white border-slate-900 shadow-sm' : 'bg-slate-50 text-slate-700 border-slate-200'}`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* SIZES AUTO-WRAP TO NEXT LINE (FLEX-WRAP) */}
                {isFashionProduct(selectedProduct) && selectedProduct.sizes && selectedProduct.sizes.length > 0 && (
                  <div className="mt-3">
                    <span className="text-xs font-bold text-slate-800 block mb-1.5">Select Size:</span>
                    <div className="flex flex-wrap items-center gap-2">
                      {selectedProduct.sizes.map((s) => (
                        <button 
                          key={s} 
                          onClick={() => setSelectedSize(s)} 
                          className={"px-3.5 py-1.5 rounded-xl text-xs font-bold border transition " + (selectedSize === s ? 'bg-red-700 text-white border-red-700 shadow-sm' : 'bg-white text-slate-700 border-slate-300 active:scale-95')}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* FLIPKART STYLE PRODUCT DETAILS */}
                <div className="mt-4 p-3.5 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col gap-2">
                  <span className="font-black text-xs text-slate-900">Product details</span>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {isFashionProduct(selectedProduct) && selectedProduct.fabric && (
                      <div><span className="text-slate-400 block text-[10px]">Fabric / Material</span><b className="text-slate-800">{selectedProduct.fabric}</b></div>
                    )}
                    {selectedProduct.expiry_date && (
                      <div><span className="text-slate-400 block text-[10px]">Expiry Date</span><b className="text-rose-600">{selectedProduct.expiry_date}</b></div>
                    )}
                    {selectedProduct.mfg_date && (
                      <div><span className="text-slate-400 block text-[10px]">Mfg Date</span><b className="text-slate-800">{selectedProduct.mfg_date}</b></div>
                    )}
                  </div>
                  <p className={`text-xs text-slate-600 leading-relaxed whitespace-pre-line mt-1 ${showFullDetails ? '' : 'line-clamp-2'}`}>
                    {selectedProduct.description}
                  </p>
                  <button onClick={() => setShowFullDetails(!showFullDetails)} className="text-red-700 text-xs font-black flex items-center gap-0.5 mt-1 self-start">
                    {showFullDetails ? <>See less <ChevronUp size={13} /></> : <>See more <ChevronDown size={13} /></>}
                  </button>
                </div>

                {/* ESTIMATED DELIVERY & RULES */}
                <div className="mt-3 flex items-center justify-between p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 bg-emerald-600 text-white rounded-xl"><Truck size={16} /></span>
                    <div>
                      <p className="font-bold text-slate-800">Estimated Delivery</p>
                      <p className="text-[11px] text-emerald-700 font-black">⚡ By {getCustomerDeliveryDate(selectedProduct.delivery_days || 2)} ({selectedProduct.delivery_days || 2} Din Mein)</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-black bg-emerald-200/80 text-emerald-900 px-2.5 py-1 rounded-lg">Fast Dispatch</span>
                </div>

                <div className="mt-2.5 p-3.5 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col gap-2 text-xs">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Store Rules</p>
                  <div className="flex items-center justify-between border-b border-slate-200/70 pb-2">
                    <div className="flex items-center gap-1.5 text-slate-700 font-semibold"><Clock size={14} className="text-amber-600" /><span>Cancellation:</span></div>
                    {Number(selectedProduct.cancel_hours || 0) > 0 ? (
                      <span className="font-black text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md text-[11px]">Within {selectedProduct.cancel_hours} Hours</span>
                    ) : (
                      <span className="font-black text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-md text-[11px]">Not Allowed</span>
                    )}
                  </div>
                  <div className="flex items-center justify-between pt-0.5">
                    <div className="flex items-center gap-1.5 text-slate-700 font-semibold"><RefreshCw size={14} className="text-emerald-600" /><span>Return / Replace:</span></div>
                    {Number(selectedProduct.return_days || 0) > 0 ? (
                      <span className="font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md text-[11px]">Within {selectedProduct.return_days} Days</span>
                    ) : (
                      <span className="font-black text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-md text-[11px]">Not Allowed</span>
                    )}
                  </div>
                </div>

                <div className="mt-4 p-3 bg-red-50/50 rounded-2xl border border-red-100 flex items-baseline justify-between">
                  <div>
                    <span className="font-black text-2xl text-red-700">₹{selectedProduct.price}</span>
                    {selectedProduct.mrp > selectedProduct.price && <span className="text-sm text-slate-400 line-through ml-2">₹{selectedProduct.mrp}</span>}
                  </div>
                  <span className="text-xs font-bold text-emerald-700">Free COD Available</span>
                </div>

                <div className="flex gap-2.5 mt-4">
                  <button type="button" onClick={() => handleAddToCart(selectedProduct)} className="flex-1 py-3.5 bg-red-50 hover:bg-red-100 text-red-700 font-black text-xs rounded-xl active:scale-95 transition">Add to Cart</button>
                  <button type="button" onClick={() => handleInitiateBuyNow(selectedProduct)} className="flex-1 py-3.5 bg-red-700 hover:bg-red-800 text-white font-black text-xs rounded-xl active:scale-95 shadow-lg transition">Buy Now</button>
                </div>
              </div>

              {/* SIMILAR PRODUCTS SECTION AT THE BOTTOM */}
              {similarItems.length > 0 && (
                <div className="mt-8 pt-6 border-t border-slate-200">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h3 className="text-sm font-black text-slate-900 tracking-tight">Similar Products</h3>
                      <p className="text-[10px] text-slate-500 font-medium">Iske jaise aur milte-julte saman</p>
                    </div>
                    <span className="text-[10px] font-bold text-red-700 bg-red-50 px-2 py-0.5 rounded-md">{similarItems.length} Products</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {similarItems.map(sim => {
                      const discount = sim.mrp > sim.price ? Math.round(((sim.mrp - sim.price) / sim.mrp) * 100) : 0;
                      return (
                        <div 
                          key={sim.id}
                          onClick={() => {
                            setSelectedProduct(sim);
                            setActiveImageIndex(0);
                            setSelectedSize(sim.sizes?.[0] || '');
                            setSelectedColor(sim.colors?.[0] || '');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs cursor-pointer active:scale-98 transition flex flex-col justify-between"
                        >
                          <div className="relative w-full h-44 bg-slate-50">
                            <img src={sim.images?.[0]} alt={sim.title} className="w-full h-full object-cover" />
                            {discount > 0 && <span className="absolute top-1.5 left-1.5 bg-red-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded">{discount}% OFF</span>}
                          </div>
                          <div className="p-2 flex flex-col justify-between flex-1">
                            <h4 className="font-bold text-xs text-slate-800 line-clamp-1">{sim.title}</h4>
                            <div className="flex items-baseline gap-1.5 mt-1">
                              <span className="font-black text-xs text-slate-900">₹{sim.price}</span>
                              {sim.mrp > sim.price && <span className="text-[10px] text-slate-400 line-through">₹{sim.mrp}</span>}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })()}
                      {/* HOME SCREEN WITH ADS SLIDER (IMAGE/TEXT), MEESHO CATEGORIES & 'B' LOADER */}
        {activeTab === 'home' && (
          <div>
            {/* 1. TOP RUNNING ADS PROMO BANNER CAROUSEL */}
            <div className="relative w-full overflow-hidden rounded-2xl mb-3 shadow-xs bg-slate-900 h-36">
              {banners[activeBannerIdx]?.image_url ? (
                <img src={banners[activeBannerIdx].image_url} alt="Offer Banner" className="w-full h-full object-cover" />
              ) : (
                <div className={`w-full h-full flex items-center justify-between p-4 text-white bg-gradient-to-r ${banners[activeBannerIdx]?.bg || 'from-red-800 to-rose-700'} transition-all duration-500`}>
                  <div className="flex-1 pr-2">
                    <span className="bg-yellow-400 text-slate-900 text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">Exclusive Rural Offer</span>
                    <h3 className="text-base font-black mt-1 leading-tight text-white drop-shadow-sm line-clamp-1">{banners[activeBannerIdx]?.title || 'Barijan Mela Offers'}</h3>
                    <p className="text-[11px] text-red-100 font-medium mt-0.5 line-clamp-1">{banners[activeBannerIdx]?.sub || 'Direct village doorstep delivery par chhoot'}</p>
                  </div>
                  <div className="text-3xl font-black text-white/30 tracking-widest pl-2 select-none">BMART</div>
                </div>
              )}
              {banners.length > 1 && (
                <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1.5">
                  {banners.map((_, idx) => (
                    <span key={idx} onClick={() => setActiveBannerIdx(idx)} className={`h-1.5 rounded-full transition-all cursor-pointer ${activeBannerIdx === idx ? 'w-5 bg-white' : 'w-1.5 bg-white/40'}`} />
                  ))}
                </div>
              )}
            </div>

            {/* 2. MEESHO-STYLE 2-ROW CIRCULAR CATEGORIES */}
            <div className="mb-4 bg-white p-3 rounded-3xl border border-slate-200/80 shadow-xs">
              <div className="grid grid-rows-2 grid-flow-col gap-x-4 gap-y-3 overflow-x-auto scrollbar-none pb-1">
                {APP_CATEGORIES.map((cat) => {
                  const isSelected = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className="flex flex-col items-center w-16 text-center group active:scale-95 transition shrink-0"
                    >
                      <div className={`w-14 h-14 rounded-full p-0.5 border-2 transition ${isSelected ? 'border-red-700 ring-2 ring-red-200 shadow-md scale-105' : 'border-slate-200'}`}>
                        <img src={cat.image} alt={cat.name} className="w-full h-full object-cover rounded-full bg-slate-100" />
                      </div>
                      <span className={`text-[10px] font-bold mt-1.5 leading-tight truncate w-full ${isSelected ? 'text-red-700 font-black' : 'text-slate-700'}`}>{cat.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. SHOPSY STYLE CLEAN & TALL PRODUCT GRID */}
            <div className="grid grid-cols-2 gap-2.5 mt-2">
              {loading ? (
                /* MEESHO-STYLE PURE 'B' LOGO LOADER (NO BOX, NO TEXT) */
                <div className="col-span-2 flex items-center justify-center py-44">
                  <div className="relative flex items-center justify-center select-none">
                    <span className="absolute text-5xl font-black text-red-300/40 animate-ping">B</span>
                    <span className="relative text-5xl font-black text-red-700 tracking-tighter animate-pulse drop-shadow-sm">B</span>
                  </div>
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="col-span-2 text-center py-16 text-xs text-slate-400 font-bold bg-white rounded-2xl p-6 border border-dashed border-slate-300">Koi product uplabdh nahi hai.</div>
              ) : (
                filteredProducts.map(p => {
                  const discountPercent = p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
                  return (
                    <div 
                      key={p.id} 
                      onClick={() => handleOpenProductDetail(p)}
                      className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col cursor-pointer active:scale-[0.98] transition hover:shadow-md"
                    >
                      <div className="relative w-full h-56 bg-slate-50 overflow-hidden">
                        <img src={p.images?.[0] || 'https://via.placeholder.com/300'} alt={p.title} className="w-full h-full object-cover" />
                        <button 
                          type="button"
                          onClick={(e) => { e.stopPropagation(); toggleWishlist(p); }} 
                          className="absolute top-2 right-2 w-7 h-7 bg-white/90 backdrop-blur-md rounded-full flex items-center justify-center shadow-sm text-slate-600 active:scale-90 transition z-10"
                        >
                          <Heart size={14} className={wishlist.some(w => w.id === p.id) ? "fill-red-600 text-red-600" : ""} />
                        </button>
                      </div>

                      <div className="p-2.5 flex flex-col justify-between flex-1 bg-white">
                        <h3 className="font-semibold text-xs text-slate-800 line-clamp-1 leading-snug">{p.title}</h3>
                        <div className="mt-1 flex items-baseline gap-1.5 flex-wrap">
                          <span className="font-black text-sm text-slate-900">₹{p.price}</span>
                          {p.mrp > p.price && (
                            <>
                              <span className="text-[11px] text-slate-400 line-through">₹{p.mrp}</span>
                              <span className="text-[11px] font-black text-emerald-600">{discountPercent}% off</span>
                            </>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-400 font-medium mt-0.5">Free Delivery</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* WISHLIST SCREEN */}
        {activeTab === 'wishlist' && (
          <div>
            <h2 className="text-sm font-black text-slate-900 mb-3 flex items-center gap-1.5"><Heart size={16} className="text-red-600 fill-red-600" /> Wishlist ({wishlist.length})</h2>
            {wishlist.length === 0 ? (
              <p className="text-center py-20 text-xs font-bold text-slate-400">Wishlist mein koi product nahi hai.</p>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {wishlist.map(p => (
                  <div key={p.id} className="bg-white rounded-2xl border p-2.5 shadow-sm relative flex flex-col justify-between">
                    <button onClick={(e) => { e.stopPropagation(); handleUnlistWishlist(p.id); }} className="absolute top-2 right-2 p-1 bg-rose-50 text-rose-600 rounded-full z-10"><Trash2 size={13} /></button>
                    <div onClick={() => handleOpenProductDetail(p)} className="cursor-pointer active:opacity-80">
                      <img src={p.images?.[0]} className="w-full h-32 object-contain rounded-xl bg-slate-50" alt={p.title} />
                      <h4 className="font-bold text-xs truncate mt-2 text-slate-900">{p.title}</h4>
                      <p className="font-black text-xs text-red-700">₹{p.price}</p>
                    </div>
                    <button onClick={() => handleAddToCart(p)} className="w-full mt-2 py-1.5 bg-red-50 text-red-700 font-extrabold text-[11px] rounded-lg active:scale-95 transition">Move to Cart</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
                      {/* CART SCREEN WITH CLICKABLE PRODUCTS */}
        {activeTab === 'cart' && (
          <div>
            <h2 className="text-sm font-black text-slate-900 mb-3 flex items-center gap-1.5"><ShoppingCart size={16} className="text-red-700" /> Aapka Cart ({cart.length})</h2>
            {cart.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-3xl p-6 border border-slate-200">
                <ShoppingCart size={40} className="mx-auto text-slate-300 mb-2" /><p className="text-xs font-bold text-slate-400">Aapka cart khaali hai</p>
                <button onClick={() => setActiveTab('home')} className="mt-4 px-4 py-2 bg-red-700 text-white text-xs font-bold rounded-xl shadow-md">Shopping Shuru Karein</button>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {cart.map((item, idx) => {
                  const minQ = getMinQty(item);
                  return (
                    <div key={idx} className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3">
                      <img src={item.images?.[0]} alt={item.title} onClick={() => handleOpenProductDetail(item)} className="w-16 h-16 rounded-xl object-contain bg-slate-100 cursor-pointer shrink-0" />
                      <div className="flex-1 min-w-0">
                        <h4 onClick={() => handleOpenProductDetail(item)} className="font-bold text-xs text-slate-900 truncate cursor-pointer hover:text-red-700">{item.title}</h4>
                        <p className="text-[11px] text-slate-500">{item.size ? `Size: ${item.size} | ` : ''}{item.color ? `Color: ${item.color} | ` : ''}₹{item.price} each</p>
                        {minQ > 1 && <p className="text-[10px] text-red-600 font-bold">Min requirement: {minQ} items</p>}
                        <div className="flex items-center gap-2 mt-2">
                          <button onClick={() => updateCartQty(item.id, item.size, item.color, -1)} className="p-1 bg-slate-100 rounded-md"><Minus size={12} /></button>
                          <span className="text-xs font-black text-slate-800">{item.quantity}</span>
                          <button onClick={() => updateCartQty(item.id, item.size, item.color, 1)} className="p-1 bg-slate-100 rounded-md"><Plus size={12} /></button>
                        </div>
                      </div>
                      <button onClick={() => updateCartQty(item.id, item.size, item.color, -item.quantity)} className="text-red-500 p-2"><Trash2 size={16} /></button>
                    </div>
                  );
                })}
                <div className="bg-white p-4 rounded-2xl border border-slate-200 mt-2 shadow-sm">
                  <div className="flex justify-between text-xs py-1 text-slate-600"><span>Product Total:</span><b className="text-slate-900">₹{totalProductAmount}</b></div>
                  <div className="flex justify-between text-xs py-1 text-slate-600"><span>Advance Delivery Fee:</span><b className="text-red-700">₹{totalDeliveryFee}</b></div>
                  <div className="border-t my-2"></div>
                  <div className="flex justify-between text-sm font-black text-slate-900"><span>Total Due (COD):</span><span>₹{totalProductAmount}</span></div>
                  <button onClick={() => { if (!currentUser) { setAuthMode('login'); setIsAuthOpen(true); } else { setCheckoutProduct(null); setIsCheckoutOpen(true); } }} className="w-full mt-4 py-3 bg-red-700 hover:bg-red-800 text-white font-extrabold text-xs rounded-xl shadow-lg transition">Checkout ({cart.length} Items)</button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ORDERS TAB */}
        {activeTab === 'orders' && (
          <div>
            <h2 className="text-sm font-black text-slate-900 mb-3 flex items-center gap-1.5"><Package size={16} className="text-red-700" /> Mere Orders</h2>
            {!currentUser ? (
              <div className="text-center py-20 bg-white rounded-3xl p-6 border"><p className="text-xs font-bold text-slate-400">Orders dekhne ke liye pehle Login karein.</p></div>
            ) : myOrders.filter(o => o.id && o.customer_phone).length === 0 ? (
              <div className="text-center py-20 bg-white rounded-3xl p-6 border border-slate-200"><Package size={36} className="mx-auto text-slate-300 mb-2" /><p className="text-xs font-bold text-slate-400">Aapka koi purana order nahi hai.</p></div>
            ) : (
              <div className="flex flex-col gap-3">
                {myOrders.filter(o => o.id && o.customer_phone).map((o) => {
                  const formattedDate = o.created_at ? new Date(o.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Recently Placed';
                  const orderItems = Array.isArray(o.items) ? o.items : [];
                  return (
                    <div key={o.id} onClick={() => setActiveOrderDetail(o)} className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs flex flex-col gap-2.5 cursor-pointer hover:border-red-300 active:scale-[0.99] transition">
                      <div className="flex justify-between items-start border-b pb-2">
                        <div><span className="font-black text-xs text-red-700">#{o.id}</span><p className="text-[10px] text-slate-400 mt-0.5">{formattedDate}</p></div>
                        <span className={"text-[10px] font-black px-2.5 py-1 rounded-full " + (o.status === 'Cancel Approved' || o.status === 'Cancelled' ? 'bg-rose-100 text-rose-700' : o.status === 'Delivered' ? 'bg-emerald-100 text-emerald-700' : o.status && o.status.includes('Requested') ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700')}>{o.status || 'Order Placed'}</span>
                      </div>
                      <div className="py-1 flex flex-col gap-2">
                        {orderItems.map((it, i) => (
                          <div key={i} className="flex items-center gap-2.5">
                            <img src={it.images?.[0] || 'https://via.placeholder.com/80'} alt={it.title} className="w-12 h-12 rounded-xl object-contain bg-slate-50 border shrink-0" />
                            <div className="flex-1 min-w-0">
                              <h5 className="font-bold text-xs text-slate-900 truncate">{it.title}</h5>
                              <p className="text-[10px] text-slate-500 mt-0.5">{it.size ? `Size: ${it.size} | ` : ''}Qty: {it.quantity || 1}</p>
                            </div>
                            <span className="font-black text-xs text-slate-900">₹{it.price * (it.quantity || 1)}</span>
                          </div>
                        ))}
                      </div>
                      <div className="border-t pt-2 flex justify-between items-center text-[11px]">
                        <span className="text-slate-500">COD Due: <b className="text-slate-900">₹{o.total_price || 0}</b></span>
                        <span className="text-red-700 font-extrabold flex items-center gap-1 text-[11px]">View Details & Tracking <RightIcon size={13} /></span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* PROFILE TAB */}
        {activeTab === 'profile' && (
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex flex-col gap-4">
            <h2 className="text-sm font-black text-slate-900">User Profile</h2>
            {currentUser ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3 p-3 bg-red-50 rounded-2xl border border-red-200">
                  <div className="relative">
                    {currentUser.avatar ? (
                      <img src={currentUser.avatar} alt="Avatar" className="w-14 h-14 rounded-full object-cover border-2 border-red-500 shadow-sm" />
                    ) : (
                      <div className="w-14 h-14 rounded-full bg-red-200 border-2 border-red-400 flex items-center justify-center font-black text-lg text-red-700">{currentUser.name.charAt(0)}</div>
                    )}
                    <label className="absolute bottom-0 right-0 bg-red-700 text-white p-1 rounded-full cursor-pointer shadow">
                      <Camera size={11} /><input type="file" accept="image/*" className="hidden" onChange={handleProfilePhotoSelect} />
                    </label>
                  </div>
                  <div>
                    <p className="font-black text-sm text-slate-900">{currentUser.name}</p>
                    <p className="text-xs text-slate-600">📞 {currentUser.phone}</p>
                    <p className="text-xs text-red-700 font-bold mt-0.5">🏡 {currentUser.villageHouse || currentUser.village || 'Address pending in profile'}</p>
                  </div>
                </div>

                <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-black text-xs text-slate-900 flex items-center gap-1.5"><MapPin size={13} className="text-red-700" /> Saved Delivery Address</span>
                    <button onClick={() => setIsEditingAddress(!isEditingAddress)} className="text-red-700 font-bold text-[11px] flex items-center gap-1"><Edit3 size={12} /> {isEditingAddress ? 'Cancel' : 'Edit Address'}</button>
                  </div>
                  {isEditingAddress ? (
                    <form onSubmit={handleSaveProfileAddress} className="flex flex-col gap-2 mt-2">
                      <input type="text" placeholder="Village / House No. / Landmark *" value={addressForm.villageHouse} onChange={e => setAddressForm({ ...addressForm, villageHouse: e.target.value })} className="w-full px-3 py-2 text-xs border rounded-xl bg-white" />
                      <input type="text" placeholder="Ward No. / Road Name *" value={addressForm.wardRoad} onChange={e => setAddressForm({ ...addressForm, wardRoad: e.target.value })} className="w-full px-3 py-2 text-xs border rounded-xl bg-white" />
                      <div className="grid grid-cols-2 gap-2">
                        <select value={addressForm.district} onChange={e => setAddressForm({ ...addressForm, district: e.target.value, block: '' })} className="w-full px-2.5 py-2 text-xs border rounded-xl bg-white font-medium">
                          <option value="">-- District (जिला) * --</option>
                          {allowedDistricts.map((d, i) => <option key={i} value={d}>{d}</option>)}
                        </select>
                        <select value={addressForm.block} disabled={!addressForm.district} onChange={e => setAddressForm({ ...addressForm, block: e.target.value })} className="w-full px-2.5 py-2 text-xs border rounded-xl bg-white font-medium">
                          <option value="">-- Block (प्रखंड) * --</option>
                          {allowedBlocksForDistrict(addressForm.district).map((b, i) => <option key={i} value={b}>{b}</option>)}
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input type="text" placeholder="Panchayat" value={addressForm.panchayat} onChange={e => setAddressForm({ ...addressForm, panchayat: e.target.value })} className="w-full px-3 py-1.5 text-xs border rounded-xl bg-white" />
                        <input type="tel" maxLength={6} placeholder="PIN Code *" value={addressForm.pincode} onChange={e => setAddressForm({ ...addressForm, pincode: e.target.value.replace(/\D/g, '') })} className="w-full px-3 py-1.5 text-xs border rounded-xl bg-white font-mono" />
                      </div>
                      <button type="submit" className="py-2.5 bg-red-700 text-white font-bold text-xs rounded-xl shadow-sm mt-1">Save Address</button>
                    </form>
                  ) : (
                    <div className="text-xs text-slate-600 leading-relaxed">
                      {currentUser.villageHouse || currentUser.village ? (
                        <>
                          <p><b>Address:</b> <span className="text-red-700 font-bold">{currentUser.villageHouse || currentUser.village}</span>, {currentUser.wardRoad || currentUser.wardNo}</p>
                          <p><b>District & Block:</b> {currentUser.district || 'N/A'} - {currentUser.block || 'N/A'}</p>
                          <p><b>Panchayat & PIN:</b> {currentUser.panchayat || 'N/A'} - {currentUser.pincode || 'N/A'}</p>
                        </>
                      ) : (
                        <p className="text-red-600 font-medium">Koi address save nahi hai. "Edit Address" par tap karke apna address bharein.</p>
                      )}
                    </div>
                  )}
                </div>
                <button onClick={handleLogout} className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition"><LogOut size={14} /> Khata Logout Karein</button>
              </div>
            ) : (
              <div className="text-center py-6">
                <p className="text-xs text-slate-500 mb-4">Fast delivery ke liye apna mobile number verify karein.</p>
                <button type="button" onClick={() => { setAuthMode('login'); setIsAuthOpen(true); }} className="w-full py-3 bg-red-700 text-white font-bold text-xs rounded-xl shadow-md active:scale-95 transition">Login / Register via 4-Digit BPIN</button>
              </div>
            )}
          </div>
        )}

        {/* GIFT CARD TAB VIEW */}
        {activeTab === 'gift-card' && (
          <div className="flex flex-col gap-4 animate-in fade-in duration-200">
            <div className="bg-gradient-to-tr from-red-700 via-rose-600 to-amber-500 rounded-3xl p-5 text-white shadow-lg relative overflow-hidden">
              <div className="relative z-10">
                <span className="bg-white/20 backdrop-blur-md text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider">BMart Exclusive</span>
                <h2 className="text-xl font-black mt-2 leading-tight">Barijan Mart Gift Card</h2>
                <p className="text-xs text-red-100 font-medium mt-1">Special festival discounts & reward vouchers</p>
                <div className="mt-6 pt-3 border-t border-white/20 flex items-center justify-between">
                  <span className="text-[11px] font-mono tracking-widest text-amber-200">BM-GIFT-2026</span>
                  <span className="bg-white text-red-700 text-xs font-black px-3 py-1 rounded-xl shadow-xs">Claim Gift</span>
                </div>
              </div>
              <Gift size={110} className="absolute -bottom-6 -right-6 text-white/15 stroke-[1.2]" />
            </div>
            <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-xs">
              <h3 className="font-black text-xs text-slate-800 mb-2">Available Coupons & Vouchers</h3>
              <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-2xl flex items-center justify-between">
                <div><span className="font-black text-xs text-amber-900 block">VILLAGE50</span><span className="text-[10px] text-amber-700 font-medium">Flat ₹50 OFF on first 3 orders</span></div>
                <button onClick={() => alert("Coupon code VILLAGE50 copied!")} className="text-[10px] font-black bg-amber-600 text-white px-2.5 py-1 rounded-lg active:scale-95 transition">Copy Code</button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* CHECKOUT SCREEN */}
      {isCheckoutOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="flex justify-between items-center border-b pb-3 mb-3">
              <h3 className="font-black text-sm text-slate-900">Order Delivery Details</h3>
              <button onClick={goBack} className="text-slate-400 font-black text-sm">✕</button>
            </div>
            <div className="flex flex-col gap-3">
              {!isCustomerAddressDeliverable() && (
                <div className="p-3 bg-rose-50 border border-rose-300 rounded-2xl flex items-start gap-2 text-rose-800 text-xs">
                  <AlertCircle size={16} className="text-rose-600 shrink-0 mt-0.5" />
                  <div><p className="font-black">Delivery Not Available!</p><p className="text-[11px] mt-0.5">Is address ({currentUser?.block || 'Current Block'} block) par delivery abhi uplabdh nahi hai. Kripya profile me jakar address change karein.</p></div>
                </div>
              )}
              <div className="p-3 bg-red-50/50 rounded-2xl border border-red-100">
                <p className="text-xs font-bold text-slate-900 mb-2">Order Items Breakdown:</p>
                {getCheckoutItems().map((it, idx) => {
                  const minQ = getMinQty(it);
                  return (
                    <div key={idx} className="flex justify-between text-xs py-1 border-b border-red-100 last:border-none">
                      <div><span className="font-bold text-slate-800">{it.title}</span><p className="text-[10px] text-slate-500">{it.size ? `Size: ${it.size} | ` : ''}{it.color ? `Color: ${it.color} | ` : ''}1 Item: ₹{it.price} | Qty: {it.quantity || minQ}</p></div>
                      <span className="font-black text-red-700">₹{it.price * (it.quantity || minQ)}</span>
                    </div>
                  );
                })}
              </div>
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-xs">
                <div className="flex justify-between items-center mb-1">
                  <span className="font-black text-slate-900">Delivery Address (Locked):</span>
                  <button onClick={() => { setIsCheckoutOpen(false); setIsEditingAddress(true); setActiveTab('profile'); }} className="text-red-700 text-[10px] font-bold underline">Change in Profile</button>
                </div>
                {currentUser?.villageHouse || currentUser?.village ? (
                  <div className="text-slate-800 leading-relaxed font-medium">
                    <p><b>Name:</b> {currentUser.name} (📞 {currentUser.phone})</p>
                    <p><b>Address:</b> {currentUser.villageHouse || currentUser.village}, <b>Ward/Road:</b> {currentUser.wardRoad || currentUser.wardNo}</p>
                    <p><b>Block:</b> {currentUser.block}, <b>Dist:</b> {currentUser.district} - {currentUser.pincode}</p>
                  </div>
                ) : (
                  <p className="text-red-600 font-bold">Kripya Profile mein jakar pehle Address aur Block bharein!</p>
                )}
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">Alternative Mobile (Optional):</label>
                <input type="tel" maxLength={10} placeholder="10-digit Alternative Mobile" value={altPhone} onChange={e => setAltPhone(e.target.value.replace(/\D/g, ''))} className="w-full px-3 py-2 text-xs border rounded-xl" />
              </div>
              <div className="my-1">
                {!customerLocation ? (
                  <button type="button" onClick={handleAllowLocation} disabled={locLoading} className="w-full py-3 bg-red-700 hover:bg-red-800 active:scale-95 text-white font-bold text-xs rounded-xl shadow transition flex items-center justify-center gap-1.5">
                    <MapPin size={16} className={locLoading ? "animate-bounce" : ""} />{locLoading ? "Detecting Live Location..." : "Allow Location"}
                  </button>
                  ) : (
                  <div className="w-full py-2.5 bg-emerald-50 border border-emerald-300 text-emerald-800 font-extrabold text-xs rounded-xl text-center shadow-sm">✓ Location Saved</div>
                )}
              </div>
              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 text-center">
                <p className="text-[11px] font-bold text-slate-700">Advance Delivery Fee: <b className="text-red-700">₹{totalDeliveryFee}</b> {totalDeliveryFee === 0 && "(Free Delivery)"}</p>
                {totalDeliveryFee > 0 && (
                  <>
                    <a href={upiPayUrl} className="mt-2.5 mb-3 w-full py-2.5 bg-gradient-to-r from-purple-700 via-indigo-700 to-blue-600 text-white font-extrabold text-xs rounded-xl shadow flex items-center justify-center gap-2"><ExternalLink size={14} /> Pay via PhonePe / GPay / Paytm</a>
                    <p className="text-[10px] text-slate-500 mb-2">Ya QR code scan karein:</p>
                    <img src={"https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=" + encodeURIComponent(upiPayUrl)} alt="UPI QR" className="mx-auto w-32 h-32 rounded-lg border p-1 bg-white" />
                    <label className="block mt-3 text-xs font-bold text-red-700 border-2 border-dashed border-red-300 bg-red-50/50 rounded-xl py-2.5 cursor-pointer">
                      {paymentScreenshot ? "✓ Payment Screenshot Attached" : "Upload Payment Screenshot *"}
                      <input type="file" accept="image/*" className="hidden" onChange={handleSlipUpload} />
                    </label>
                    <input type="text" placeholder="Enter 12-digit UTR No (Optional)" value={utrNumber} onChange={e => setUtrNumber(e.target.value)} className="w-full mt-2 px-3 py-2 text-xs border border-slate-300 bg-white rounded-xl text-center font-mono" />
                  </>
                )}
              </div>
              <button onClick={handleExecuteOrder} disabled={isSubmittingOrder || !isCustomerAddressDeliverable()} className={`w-full py-3.5 text-white font-extrabold text-xs rounded-xl shadow-lg transition ${!isCustomerAddressDeliverable() ? 'bg-slate-400 cursor-not-allowed' : 'bg-red-700 hover:bg-red-800'}`}>
                {isSubmittingOrder ? "Confirming Order..." : !isCustomerAddressDeliverable() ? "Delivery Blocked in This Area" : "Confirm & Place Order"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODERN 5-TAB BOTTOM NAVIGATION BAR (WITH CENTER GIFT CARD HIGHLIGHT) */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/80 shadow-[0_-4px_20px_rgba(0,0,0,0.05)] max-w-md mx-auto">
        <div className="flex items-center justify-around py-2 px-1">
          <button type="button" onClick={() => { setActiveTab('home'); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className={`flex flex-col items-center justify-center flex-1 py-1 transition active:scale-95 ${activeTab === 'home' ? 'text-red-700 font-black' : 'text-slate-400 font-semibold'}`}>
            <Home size={20} className={activeTab === 'home' ? 'stroke-[2.5]' : 'stroke-[1.8]'} /><span className="text-[10px] mt-1 tracking-tight">Home</span>
          </button>
          <button type="button" onClick={() => { if (!currentUser) { setAuthMode('login'); setIsAuthOpen(true); } else setActiveTab('cart'); }} className={`flex flex-col items-center justify-center flex-1 py-1 relative transition active:scale-95 ${activeTab === 'cart' ? 'text-red-700 font-black' : 'text-slate-400 font-semibold'}`}>
            <div className="relative">
              <ShoppingCart size={20} className={activeTab === 'cart' ? 'stroke-[2.5]' : 'stroke-[1.8]'} />
              {cart.length > 0 && <span className="absolute -top-1.5 -right-2.5 bg-amber-400 text-slate-900 font-black text-[9px] w-4 h-4 rounded-full flex items-center justify-center shadow-xs">{cart.reduce((sum, item) => sum + (item.quantity || 1), 0)}</span>}
            </div>
            <span className="text-[10px] mt-1 tracking-tight">Cart</span>
          </button>
          <button type="button" onClick={() => setActiveTab('gift-card')} className={`flex flex-col items-center justify-center flex-1 py-1 transition active:scale-95 ${activeTab === 'gift-card' ? 'text-red-700 font-black' : 'text-slate-500 font-semibold'}`}>
            <div className={`p-1.5 rounded-2xl transition ${activeTab === 'gift-card' ? 'bg-red-50 text-red-700 ring-2 ring-red-100 scale-105' : 'text-slate-700'}`}>
              <Gift size={22} className={activeTab === 'gift-card' ? 'stroke-[2.5] text-red-700' : 'stroke-[2]'} />
            </div>
            <span className={`text-[10px] tracking-tight ${activeTab === 'gift-card' ? 'font-black text-red-700' : 'font-bold text-slate-700'}`}>Gift Card</span>
          </button>
          <button type="button" onClick={() => { if (!currentUser) { setAuthMode('login'); setIsAuthOpen(true); } else setActiveTab('orders'); }} className={`flex flex-col items-center justify-center flex-1 py-1 transition active:scale-95 ${activeTab === 'orders' ? 'text-red-700 font-black' : 'text-slate-400 font-semibold'}`}>
            <Package size={20} className={activeTab === 'orders' ? 'stroke-[2.5]' : 'stroke-[1.8]'} /><span className="text-[10px] mt-1 tracking-tight">Orders</span>
          </button>
          <button type="button" onClick={() => setActiveTab('profile')} className={`flex flex-col items-center justify-center flex-1 py-1 transition active:scale-95 ${activeTab === 'profile' ? 'text-red-700 font-black' : 'text-slate-400 font-semibold'}`}>
            <User size={20} className={activeTab === 'profile' ? 'stroke-[2.5]' : 'stroke-[1.8]'} /><span className="text-[10px] mt-1 tracking-tight">Profile</span>
          </button>
        </div>
      </nav>
    </div>
  );
            }
  
                            
              
      
                        
      
                
  
  
        
    
                                  
          

  
  
  
  
  
