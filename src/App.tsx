import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Apple,
  ArrowRight,
  Droplet,
  Flame,
  Activity,
  Plus,
  Trash2,
  Settings,
  Camera,
  Upload,
  History,
  BarChart2,
  Download,
  Sparkles,
  RefreshCw,
  AlertCircle,
  Database,
  Calendar,
  X,
  Check,
  Crown,
  Zap,
  Scale,
  CreditCard,
  Smartphone,
  Lock,
  Shield,
  ChevronRight,
  LogOut,
  Sun,
  Moon,
  TrendingUp,
  Heart,
  Award
} from 'lucide-react';
import anime from 'animejs';
import { useUser, useAuth, useClerk, SignIn, SignUp } from '@clerk/clerk-react';

// Theme Config: "Warm Mint Healthy"
// Accent color: emerald-500, dark-slate: slate-800

interface UserGoals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  water: number;
}

interface UserProfile {
  id: string;
  name: string;
  email: string;
  goals: UserGoals;
}

interface MealItem {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  confidence: number;
}

interface MealLog {
  id: string;
  mealType: string;
  photoUrl: string;
  briefReasoning: string;
  totalMacros: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  items: MealItem[];
  loggedAt: string;
}

interface WaterLog {
  id: string;
  amountMl: number;
  loggedAt: string;
}

interface DashboardData {
  user: UserProfile;
  totals: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    water: number;
  };
  goals: UserGoals;
  streak: number;
  mealsCountToday: number;
  waterLogsTodayCount: number;
}

interface AnalyticsDay {
  date: string;
  label: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  water: number;
}

const DEMO_MEALS = [
  {
    name: 'Grilled Salmon & Broccoli',
    type: 'Lunch',
    url: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=300&q=80',
    description: 'Fresh grilled salmon fillet with steamed broccoli florets and brown rice.'
  },
  {
    name: 'Avocado Egg Toast',
    type: 'Breakfast',
    url: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=300&q=80',
    description: 'Toasted sourdough bread topped with mashed avocado and a sunny-side-up egg.'
  },
  {
    name: 'Greek Yogurt with Berries',
    type: 'Snack',
    url: 'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=300&q=80',
    description: 'Creamy Greek yogurt topped with fresh blueberries, raspberries, and a drizzle of honey.'
  }
];

export default function App() {
  // Clerk authentication hooks
  const { isLoaded: clerkLoaded, isSignedIn, user: clerkUser } = useUser();
  const { getToken } = useAuth();
  const clerk = useClerk();

  const [activeTab, setActiveTab] = useState<'dashboard' | 'scanner' | 'text-analysis' | 'analytics' | 'history' | 'settings'>('dashboard');
  const [dbStatus, setDbStatus] = useState({ database: 'loading', geminiActive: false, groqActive: false });
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [meals, setMeals] = useState<MealLog[]>([]);
  const [waterLogs, setWaterLogs] = useState<WaterLog[]>([]);
  const [analyticsData, setAnalyticsData] = useState<AnalyticsDay[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Dark / Light Theme
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('ht_dark_mode');
    return saved ? JSON.parse(saved) : false;
  });

  // Landing page section state (auth section now shows Clerk components)
  const [isSignUp, setIsSignUp] = useState(false);
  const [landingSection, setLandingSection] = useState<'home' | 'about' | 'auth'>('home');

  // AI Text Analyzer states
  const [textMealDescription, setTextMealDescription] = useState<string>('');
  const [textMealType, setTextMealType] = useState<string>('Lunch');
  const [analyzingText, setAnalyzingText] = useState<boolean>(false);
  const [textAnalysisResult, setTextAnalysisResult] = useState<any | null>(null);
  const [textAnalysisError, setTextAnalysisError] = useState<string | null>(null);

  // Scanner Form state
  const [scanning, setScanning] = useState<boolean>(false);
  const [scanMealType, setScanMealType] = useState<string>('Lunch');
  const [scanImage, setScanImage] = useState<string | null>(null);
  const [scanMimeType, setScanMimeType] = useState<string>('image/jpeg');
  const [scanResult, setScanResult] = useState<MealLog | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [savingScan, setSavingScan] = useState<boolean>(false);
  const [confirmDeleteMealId, setConfirmDeleteMealId] = useState<string | null>(null);
  const [confirmDeleteWaterId, setConfirmDeleteWaterId] = useState<string | null>(null);

  // Manual Log Form state
  const [showManualForm, setShowManualForm] = useState<boolean>(false);
  const [manualMealType, setManualMealType] = useState<string>('Breakfast');
  const [manualName, setManualName] = useState<string>('');
  const [manualCalories, setManualCalories] = useState<number>(350);
  const [manualProtein, setManualProtein] = useState<number>(15);
  const [manualCarbs, setManualCarbs] = useState<number>(40);
  const [manualFat, setManualFat] = useState<number>(10);
  const [manualNotes, setManualNotes] = useState<string>('');

  // Water Form state
  const [customWaterMl, setCustomWaterMl] = useState<string>('');
  const [loggingWater, setLoggingWater] = useState<boolean>(false);

  // Settings State
  const [settingsName, setSettingsName] = useState<string>('');
  const [settingsGoalCal, setSettingsGoalCal] = useState<number>(2000);
  const [settingsGoalProt, setSettingsGoalProt] = useState<number>(130);
  const [settingsGoalCarb, setSettingsGoalCarb] = useState<number>(250);
  const [settingsGoalFat, setSettingsGoalFat] = useState<number>(65);
  const [settingsGoalWater, setSettingsGoalWater] = useState<number>(2500);
  const [savingSettings, setSavingSettings] = useState<boolean>(false);

  // New Fitness, BMI, steps and premium features
  const [height, setHeight] = useState<number>(170);
  const [currentWeight, setCurrentWeight] = useState<number>(70);
  const [targetWeight, setTargetWeight] = useState<number>(65);
  const [gender, setGender] = useState<string>('male');
  const [age, setAge] = useState<number>(25);
  const [activityLevel, setActivityLevel] = useState<string>('moderate');
  const [objective, setObjective] = useState<string>('maintain_recomp');
  const [userPremium, setUserPremium] = useState<boolean>(false);
  const [razorpayPaymentId, setRazorpayPaymentId] = useState<string>('');
  const [mealPlan, setMealPlan] = useState<any>(null);
  const [stepGoal, setStepGoal] = useState<number>(8000);
  const [dailySteps, setDailySteps] = useState<Record<string, number>>({});
  const [generatingMealPlan, setGeneratingMealPlan] = useState<boolean>(false);
  const [showPremiumModal, setShowPremiumModal] = useState<boolean>(false);
  const [customStepsInput, setCustomStepsInput] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Apply dark mode to document root
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('ht_dark_mode', JSON.stringify(darkMode));
  }, [darkMode]);

  // Scroll reveal via IntersectionObserver
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );
    const elements = document.querySelectorAll('.scroll-reveal, .scroll-reveal-left, .scroll-reveal-right');
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  });

  // Animate macro bars with anime.js when dashboard changes
  useEffect(() => {
    if (dashboard && activeTab === 'dashboard') {
      setTimeout(() => {
        const bars = document.querySelectorAll('.macro-bar-fill');
        bars.forEach((bar) => {
          const pct = (bar as HTMLElement).getAttribute('data-pct') || '0';
          anime({
            targets: bar,
            width: pct + '%',
            duration: 1200,
            easing: 'easeOutExpo',
          });
        });
      }, 100);
    }
  }, [dashboard, activeTab]);

  // Helper: get auth headers with Clerk Bearer token
  const getAuthHeaders = useCallback(async (includeContentType = false): Promise<Record<string, string>> => {
    const headers: Record<string, string> = {};
    if (includeContentType) {
      headers['Content-Type'] = 'application/json';
    }
    try {
      const token = await getToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    } catch (e) {
      console.warn('Failed to get Clerk token:', e);
    }
    return headers;
  }, [getToken]);

  // Load data when Clerk auth state changes
  useEffect(() => {
    if (clerkLoaded && isSignedIn) {
      fetchInitialData();
    } else if (clerkLoaded && !isSignedIn) {
      setLoading(false);
    }
  }, [clerkLoaded, isSignedIn]);

  const fetchInitialData = async (retries = 5, delay = 1000) => {
    if (!isSignedIn) return;
    setLoading(true);
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        const headers = await getAuthHeaders();
        const [statusRes, dashboardRes, mealsRes, waterRes, analyticsRes] = await Promise.all([
          fetch('/api/status', { headers }),
          fetch('/api/dashboard', { headers }),
          fetch('/api/meals', { headers }),
          fetch('/api/water', { headers }),
          fetch('/api/analytics', { headers })
        ]);

        if (statusRes.ok) setDbStatus(await statusRes.json());
        
        if (dashboardRes.ok) {
          const dash = await dashboardRes.json();
          setDashboard(dash);
          // Sync settings fields
          setSettingsName(dash.user.name);
          setSettingsGoalCal(dash.goals.calories);
          setSettingsGoalProt(dash.goals.protein);
          setSettingsGoalCarb(dash.goals.carbs);
          setSettingsGoalFat(dash.goals.fat);
          setSettingsGoalWater(dash.goals.water);

          // Sync our customized user profile fields
          setHeight(dash.user.height ?? 170);
          setCurrentWeight(dash.user.currentWeight ?? 70);
          setTargetWeight(dash.user.targetWeight ?? 65);
          setGender(dash.user.gender ?? 'male');
          setAge(dash.user.age ?? 25);
          setActivityLevel(dash.user.activityLevel ?? 'moderate');
          setObjective(dash.user.objective ?? 'maintain_recomp');
          setUserPremium(dash.user.isPremium ?? false);
          setRazorpayPaymentId(dash.user.razorpayPaymentId ?? '');
          
          if (dash.user.mealPlan) {
            try {
              setMealPlan(JSON.parse(dash.user.mealPlan));
            } catch (e) {
              console.error('Error parsing meal plan:', e);
            }
          } else {
            setMealPlan(null);
          }
          
          setStepGoal(dash.user.stepGoal ?? 8000);
          setDailySteps(dash.user.dailySteps ?? {});
        }

        if (mealsRes.ok) setMeals(await mealsRes.json());
        if (waterRes.ok) setWaterLogs(await waterRes.json());
        if (analyticsRes.ok) setAnalyticsData(await analyticsRes.json());

        // Successfully fetched all data, break out of retry loop
        break;
      } catch (e) {
        console.warn(`Attempt ${attempt} to fetch initial data failed:`, e);
        if (attempt === retries) {
          console.error('Error fetching dashboard data after maximum retries:', e);
        } else {
          // Wait before the next attempt with simple backoff
          await new Promise((resolve) => setTimeout(resolve, delay * attempt));
        }
      }
    }
    setLoading(false);
  };

  const handleRefresh = async () => {
    await fetchInitialData();
  };

  // Clerk-based logout
  const handleLogout = async () => {
    await clerk.signOut();
    setDashboard(null);
    setMeals([]);
    setWaterLogs([]);
    setAnalyticsData([]);
    setLandingSection('home');
    setIsSignUp(false);
  };

  // AI Text Analyzer handler
  const handleAnalyzeText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!textMealDescription.trim()) return;

    setAnalyzingText(true);
    setTextAnalysisResult(null);
    setTextAnalysisError(null);

    try {
      const headers = await getAuthHeaders(true);

      const res = await fetch('/api/meals/analyze-text', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          text: textMealDescription,
          mealType: textMealType
        })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'AI text analysis failed.');
      }

      const data = await res.json();
      setTextAnalysisResult(data);
    } catch (err: any) {
      console.error(err);
      setTextAnalysisError(err.message || 'Failed to analyze text. Please verify GEMINI_API_KEY is configured.');
    } finally {
      setAnalyzingText(false);
    }
  };

  const handleSaveTextMeal = async () => {
    if (!textAnalysisResult) return;
    setSavingScan(true);
    try {
      const headers = await getAuthHeaders(true);

      const res = await fetch('/api/meals/manual', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          mealType: textAnalysisResult.mealType,
          photoUrl: '', 
          briefReasoning: textAnalysisResult.briefReasoning,
          totalMacros: textAnalysisResult.totalMacros,
          items: textAnalysisResult.items
        })
      });

      if (!res.ok) {
        const errObj = await res.json();
        throw new Error(errObj.error || 'Server failed to save the meal nutrients.');
      }

      setTextAnalysisResult(null);
      setTextMealDescription('');
      await fetchInitialData();
      setActiveTab('dashboard');
    } catch (e: any) {
      console.error('Save text analysis error:', e);
      setTextAnalysisError(e.message || 'Failed to save nutrients to daily meal plan.');
    } finally {
      setSavingScan(false);
    }
  };

  // Water logging functions
  const handleLogWater = async (amount: number) => {
    setLoggingWater(true);
    try {
      const headers = await getAuthHeaders(true);
      const res = await fetch('/api/water', {
        method: 'POST',
        headers,
        body: JSON.stringify({ amountMl: amount })
      });
      if (res.ok) {
        await fetchInitialData();
        setCustomWaterMl('');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoggingWater(false);
    }
  };

  const handleDeleteWater = async (id: string) => {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`/api/water/${id}`, { 
        method: 'DELETE',
        headers
      });
      if (res.ok) {
        setConfirmDeleteWaterId(null);
        await fetchInitialData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Manual Meal logging function
  const handleLogMealManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualName) return;

    try {
      const headers = await getAuthHeaders(true);
      const res = await fetch('/api/meals/manual', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          mealType: manualMealType,
          briefReasoning: manualNotes || `${manualName} (manual entry)`,
          totalMacros: {
            calories: manualCalories,
            protein: manualProtein,
            carbs: manualCarbs,
            fat: manualFat
          },
          items: [{
            name: manualName,
            calories: manualCalories,
            protein: manualProtein,
            carbs: manualCarbs,
            fat: manualFat,
            confidence: 100
          }]
        })
      });

      if (res.ok) {
        setShowManualForm(false);
        setManualName('');
        setManualNotes('');
        await fetchInitialData();
        setActiveTab('dashboard');
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Scan File Selection helper
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setScanMimeType(file.type);
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = (reader.result as string).split(',')[1];
      setScanImage(base64);
      setScanResult(null);
      setScanError(null);
    };
    reader.readAsDataURL(file);
  };

  // Scan Demo image handler
  const handleSelectDemoMeal = async (demo: typeof DEMO_MEALS[0]) => {
    setScanning(true);
    setScanResult(null);
    setScanError(null);
    setScanMealType(demo.type);

    try {
      const imgRes = await fetch(demo.url);
      const blob = await imgRes.blob();
      
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = (reader.result as string).split(',')[1];
        setScanImage(base64);
        setScanMimeType(blob.type || 'image/jpeg');
        
        await triggerScan(base64, blob.type || 'image/jpeg', demo.type);
      };
      reader.readAsDataURL(blob);
    } catch (e) {
      console.error('Demo load error:', e);
      setScanError('Failed to load demo image from Unsplash. Please try uploading a manual image.');
      setScanning(false);
    }
  };

  const triggerScan = async (base64Image: string, mime: string, mealType: string) => {
    setScanning(true);
    setScanError(null);
    try {
      const headers = await getAuthHeaders(true);
      const response = await fetch('/api/meals/scan', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          image: base64Image,
          mimeType: mime,
          mealType: mealType
        })
      });

      if (!response.ok) {
        const errObj = await response.json();
        throw new Error(errObj.error || 'Server returned an error scanning your meal.');
      }

      const parsedLog: MealLog = await response.json();
      setScanResult(parsedLog);
    } catch (e: any) {
      console.error('Scanning error:', e);
      setScanError(e.message || 'Plate scan failed. Ensure GEMINI_API_KEY is configured in Secrets.');
    } finally {
      setScanning(false);
    }
  };

  const handleSaveScannedMeal = async () => {
    if (!scanResult) return;
    setSavingScan(true);
    try {
      const headers = await getAuthHeaders(true);
      const res = await fetch('/api/meals/manual', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          mealType: scanResult.mealType,
          photoUrl: scanResult.photoUrl,
          briefReasoning: scanResult.briefReasoning,
          totalMacros: scanResult.totalMacros,
          items: scanResult.items
        })
      });

      if (!res.ok) {
        const errObj = await res.json();
        throw new Error(errObj.error || 'Server failed to save your scanned nutrients.');
      }

      setScanResult(null);
      setScanImage(null);
      await fetchInitialData();
      setActiveTab('dashboard');
    } catch (e: any) {
      console.error('Save scanned error:', e);
      setScanError(e.message || 'Failed to save scanned nutrients to daily meal plan.');
    } finally {
      setSavingScan(false);
    }
  };

  const handleScanSubmit = async () => {
    if (!scanImage) return;
    await triggerScan(scanImage, scanMimeType, scanMealType);
  };

  const handleDeleteMeal = async (id: string) => {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`/api/meals/${id}`, { 
        method: 'DELETE',
        headers
      });
      if (res.ok) {
        setConfirmDeleteMealId(null);
        await fetchInitialData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Update Settings
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const headers = await getAuthHeaders(true);
      const res = await fetch('/api/user', {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          name: settingsName,
          goals: {
            calories: settingsGoalCal,
            protein: settingsGoalProt,
            carbs: settingsGoalCarb,
            fat: settingsGoalFat,
            water: settingsGoalWater
          }
        })
      });
      if (res.ok) {
        await fetchInitialData();
        alert('Goals and profile settings updated successfully!');
        setActiveTab('dashboard');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSavingSettings(false);
    }
  };

  // Save/update full user fitness profile
  const handleSaveFitnessProfile = async (customFields: any) => {
    try {
      const headers = await getAuthHeaders(true);
      const res = await fetch('/api/user', {
        method: 'PUT',
        headers,
        body: JSON.stringify(customFields)
      });
      if (res.ok) {
        await fetchInitialData();
        return true;
      }
    } catch (e) {
      console.error('Error updating fitness profile:', e);
    }
    return false;
  };

  // Helper to log daily step counts
  const handleLogSteps = async (stepsToAdd: number) => {
    const todayStr = new Date().toISOString().substring(0, 10);
    const updatedSteps = { ...dailySteps };
    updatedSteps[todayStr] = (updatedSteps[todayStr] || 0) + stepsToAdd;
    
    setDailySteps(updatedSteps);
    await handleSaveFitnessProfile({ dailySteps: updatedSteps });
  };

  // Helper to set customized step goals
  const handleSetStepGoal = async (newGoal: number) => {
    if (newGoal > 0) {
      setStepGoal(newGoal);
      await handleSaveFitnessProfile({ stepGoal: newGoal });
    }
  };

  // Trigger AI Meal Plan Generation
  const handleGenerateMealPlan = async () => {
    setGeneratingMealPlan(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/meals/generate-plan', {
        method: 'POST',
        headers
      });
      if (res.ok) {
        const plan = await res.json();
        setMealPlan(plan);
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to generate meal plan. Please check your config.');
      }
    } catch (e: any) {
      console.error(e);
      alert('Error connecting to premium meal plan engine.');
    } finally {
      setGeneratingMealPlan(false);
    }
  };

  // Complete the premium payment verification on the backend
  const handleCompletePremiumPayment = async (paymentId: string) => {
    try {
      const headers = await getAuthHeaders(true);
      const res = await fetch('/api/premium/verify', {
        method: 'POST',
        headers,
        body: JSON.stringify({ razorpayPaymentId: paymentId })
      });
      if (res.ok) {
        const data = await res.json();
        setUserPremium(true);
        setRazorpayPaymentId(paymentId);
        if (data.user?.mealPlan) {
          try {
            setMealPlan(JSON.parse(data.user.mealPlan));
          } catch(e) {}
        }
        setShowPremiumModal(false);
        setActiveTab('meal-plan');
        return true;
      }
      return false;
    } catch (e) {
      console.error(e);
      return false;
    }
  };

  // simulated razorpay sandbox trigger - now opens the detailed modal
  const handleTriggerRazorpaySandbox = () => {
    setShowPremiumModal(true);
  };

  // Render gorgeous product-like landing, about, signup/login
  const renderLandingPage = () => {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans selection:bg-emerald-100 selection:text-emerald-900" id="landing_canvas">
        {/* LANDING NAVIGATION HEADER */}
        <header className="sticky top-0 z-50 px-6 py-4 transition-all duration-300 border-b" style={{ background: 'var(--navbar-bg)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', borderColor: 'var(--border-secondary)' }}>
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center space-x-2.5 btn-magnetic cursor-pointer" onClick={() => setLandingSection('home')}>
              <div className="bg-gradient-to-br from-emerald-400 to-emerald-600 text-white p-2 rounded-xl shadow-md shadow-emerald-500/25">
                <Apple className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xl font-black tracking-tight" style={{ color: 'var(--text-primary)' }}>HealthTracker</span>
                <span className="text-[10px] text-emerald-500 font-bold ml-1.5 px-2 py-0.5 rounded-full border border-emerald-500/20" style={{ backgroundColor: 'var(--accent-light)' }}>AI 3.5</span>
              </div>
            </div>

            <nav className="hidden md:flex items-center space-x-8 text-sm font-semibold">
              <button 
                onClick={() => setLandingSection('home')} 
                className={`transition cursor-pointer ${landingSection === 'home' ? 'text-emerald-600' : 'text-slate-500 hover:text-slate-900'}`}
              >
                Product Tour
              </button>
              <button 
                onClick={() => {
                  setLandingSection('home');
                  setTimeout(() => {
                    document.getElementById('pricing_section')?.scrollIntoView({ behavior: 'smooth' });
                  }, 100);
                }} 
                className="transition cursor-pointer text-slate-500 hover:text-slate-900"
              >
                Pricing Plans
              </button>
              <button 
                onClick={() => setLandingSection('about')} 
                className={`transition cursor-pointer ${landingSection === 'about' ? 'text-emerald-600' : 'text-slate-500 hover:text-slate-900'}`}
              >
                About & Tech Stack
              </button>
              <button 
                onClick={() => { setLandingSection('auth'); setIsSignUp(false); setAuthError(null); }} 
                className={`transition cursor-pointer ${landingSection === 'auth' && !isSignUp ? 'text-emerald-600' : 'text-slate-500 hover:text-slate-900'}`}
              >
                Sign In
              </button>
            </nav>

            <div className="flex items-center space-x-3">
              {landingSection === 'auth' ? (
                <button
                  onClick={() => setLandingSection('home')}
                  className="text-xs font-bold text-slate-500 hover:text-slate-900 px-3.5 py-2 hover:bg-slate-100 rounded-xl transition"
                >
                  Back to Tour
                </button>
              ) : (
                <>
                  <button 
                    onClick={() => { setLandingSection('auth'); setIsSignUp(false); setAuthError(null); }}
                    className="text-xs font-bold text-slate-600 hover:text-slate-900 px-3.5 py-2 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                  >
                    Log In
                  </button>
                  <button 
                    onClick={() => { setLandingSection('auth'); setIsSignUp(true); setAuthError(null); }}
                    className="text-xs font-bold bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-xl transition shadow-sm shadow-emerald-500/10 cursor-pointer"
                  >
                    Get Started
                  </button>
                </>
              )}
            </div>
          </div>
        </header>

        {/* 1. TOUR HOME PAGE */}
        {landingSection === 'home' && (
          <div className="flex-grow flex flex-col relative">
            {/* FLOATING SVG BACKGROUND ELEMENTS */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none -z-10">
              <div className="absolute top-20 left-10 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl opacity-50" />
              <div className="absolute top-40 right-10 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl opacity-50" />
              <svg className="absolute top-32 left-[10%] w-24 h-24 opacity-20 svg-float-1" viewBox="0 0 100 100" fill="none" stroke="var(--accent)" strokeWidth="2">
                <circle cx="50" cy="50" r="40" strokeDasharray="5 5" />
                <path d="M50 30 L50 70 M30 50 L70 50" />
              </svg>
              <svg className="absolute top-64 right-[15%] w-16 h-16 opacity-30 svg-float-2" viewBox="0 0 80 80">
                <rect x="20" y="20" width="40" height="40" rx="8" stroke="var(--accent)" strokeWidth="3" fill="none" transform="rotate(45 40 40)"/>
              </svg>
              <svg className="absolute top-[40vh] left-[20%] w-12 h-12 opacity-30 svg-float-3" viewBox="0 0 50 50">
                <path d="M25 0 L50 50 L0 50 Z" fill="var(--accent)" opacity="0.2"/>
              </svg>
            </div>

            {/* HERO SECTION */}
            <section className="py-20 md:py-32 px-6 max-w-5xl mx-auto text-center space-y-8 animate-fade-in-up">
              <div className="inline-flex items-center space-x-2 border px-4 py-2 rounded-full text-xs font-bold mx-auto transition-colors" style={{ backgroundColor: 'var(--accent-light)', borderColor: 'var(--accent-glow)', color: 'var(--accent)' }}>
                <Sparkles className="w-4 h-4 animate-pulse" />
                <span>Next-Gen AI Nutrition Engine</span>
              </div>
              <h1 className="text-5xl md:text-7xl font-black tracking-tight leading-tight" style={{ color: 'var(--text-primary)' }}>
                Intelligent Nutrition,<br />
                <span style={{ background: 'linear-gradient(to right, #10b981, #06b6d4)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>Made Effortless.</span>
              </h1>
              <p className="text-base md:text-xl max-w-3xl mx-auto leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Log meals instantly. Snap a photo of your plate or write a fast plain-text description. Gemini 3.5 AI calculates ingredients, portion weights, and macros in milliseconds.
              </p>
              <div className="pt-6 flex flex-wrap justify-center gap-4">
                <button
                  onClick={() => { setLandingSection('auth'); setIsSignUp(true); setAuthError(null); }}
                  className="px-10 py-4 text-white rounded-2xl text-sm font-black shadow-xl transition-all btn-magnetic cursor-pointer flex items-center gap-2"
                  style={{ background: 'linear-gradient(135deg, #10b981 0%, #047857 100%)' }}
                >
                  <span>Start Tracking for Free</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setLandingSection('about')}
                  className="px-10 py-4 border rounded-2xl text-sm font-black transition-all btn-magnetic cursor-pointer flex items-center gap-2"
                  style={{ backgroundColor: 'var(--bg-tertiary)', borderColor: 'var(--border-primary)', color: 'var(--text-primary)' }}
                >
                  <Activity className="w-4 h-4 text-emerald-500" />
                  <span>Explore the Tech</span>
                </button>
              </div>

              {/* FLOATING FEATURES DECK */}
              <div className="pt-20 grid grid-cols-1 md:grid-cols-4 gap-6 max-w-6xl mx-auto scroll-reveal">
                <div className="p-6 rounded-3xl border shadow-lg text-left btn-magnetic transition-all duration-300 group" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-primary)' }}>
                  <div className="p-3 rounded-2xl inline-block mb-4 transition-transform group-hover:scale-110 group-hover:rotate-6 shadow-md" style={{ backgroundColor: 'var(--accent-light)', color: 'var(--accent)' }}>
                    <Camera className="w-6 h-6" />
                  </div>
                  <h3 className="font-extrabold text-sm" style={{ color: 'var(--text-primary)' }}>📸 AI Plate Scanner</h3>
                  <p className="text-xs mt-2 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>Simply upload a picture of any meal. Gemini recognizes dishes and maps constituents instantly.</p>
                </div>

                <div className="p-6 rounded-3xl border shadow-lg text-left btn-magnetic transition-all duration-300 group delay-100" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-primary)' }}>
                  <div className="p-3 rounded-2xl inline-block mb-4 transition-transform group-hover:scale-110 group-hover:-rotate-6 shadow-md" style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <h3 className="font-extrabold text-sm" style={{ color: 'var(--text-primary)' }}>💬 AI Quick Text Log</h3>
                  <p className="text-xs mt-2 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>Type "100g raw chana & eggs". Our natural-language parser extracts exact nutrition elements.</p>
                </div>

                <div className="p-6 rounded-3xl border shadow-lg text-left btn-magnetic transition-all duration-300 group delay-200" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-primary)' }}>
                  <div className="p-3 rounded-2xl inline-block mb-4 transition-transform group-hover:scale-110 group-hover:rotate-6 shadow-md" style={{ backgroundColor: 'rgba(14, 165, 233, 0.1)', color: '#0ea5e9' }}>
                    <Droplet className="w-6 h-6" />
                  </div>
                  <h3 className="font-extrabold text-sm" style={{ color: 'var(--text-primary)' }}>💧 Fluid Companion</h3>
                  <p className="text-xs mt-2 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>Track daily hydration target levels with clean interactive preset cups and metric gauges.</p>
                </div>

                <div className="p-6 rounded-3xl border shadow-lg text-left btn-magnetic transition-all duration-300 group delay-300" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-primary)' }}>
                  <div className="p-3 rounded-2xl inline-block mb-4 transition-transform group-hover:scale-110 group-hover:-rotate-6 shadow-md" style={{ backgroundColor: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b' }}>
                    <BarChart2 className="w-6 h-6" />
                  </div>
                  <h3 className="font-extrabold text-sm" style={{ color: 'var(--text-primary)' }}>📈 Smart Analytics</h3>
                  <p className="text-xs mt-2 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>View clean 7-day progress bars and macro balances comparing your real logs to designated goals.</p>
                </div>
              </div>
            </section>

            {/* INTERACTIVE AI PREVIEW (SIMULATOR) */}
            <section className="py-20 px-6 border-y scroll-reveal" style={{ backgroundColor: 'var(--bg-tertiary)', borderColor: 'var(--border-secondary)' }}>
              <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-10 items-center">
                <div className="md:col-span-5 space-y-5 text-left">
                  <div className="font-extrabold text-xs uppercase tracking-widest flex items-center gap-2" style={{ color: 'var(--accent)' }}>
                    <Zap className="w-4 h-4" /> Try it yourself
                  </div>
                  <h2 className="text-3xl md:text-4xl font-black tracking-tight" style={{ color: 'var(--text-primary)' }}>AI Language Parser Simulator</h2>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    Experience the core text intelligence engine right here. We've built standard food profiles for quick demonstration. Click one to see how AI breaks down macros in real-time.
                  </p>
                  <div className="space-y-3 pt-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Click a quick sample food:</div>
                    <div className="flex flex-wrap gap-2">
                      {['100 grams chana raw', '2 boiled eggs & a banana', 'Salmon fillet with brown rice'].map((sampleText) => (
                        <button
                          key={sampleText}
                          onClick={() => {
                            setTextMealDescription(sampleText);
                            setLandingSection('auth');
                            setIsSignUp(true);
                            setAuthError('To experience full AI saves, register your free profile first!');
                          }}
                          className="px-4 py-2 border text-xs font-bold rounded-xl transition-all btn-magnetic cursor-pointer"
                          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-primary)', color: 'var(--text-primary)' }}
                        >
                          "{sampleText}"
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="md:col-span-7 rounded-3xl shadow-2xl space-y-4 font-mono text-xs text-left overflow-hidden border border-slate-700 hover:border-slate-500 transition-colors" style={{ background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)' }}>
                  <div className="flex items-center justify-between border-b border-slate-700/50 p-4 bg-slate-900/50">
                    <div className="flex items-center space-x-2">
                      <span className="w-3 h-3 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.6)]" />
                      <span className="w-3 h-3 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]" />
                      <span className="w-3 h-3 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]" />
                    </div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                      <Sparkles className="w-3 h-3 text-emerald-400" /> Gemini Parsing Engine
                    </span>
                  </div>
                  <div className="p-6 pt-2">
                    <div className="text-slate-300">
                      <span className="text-emerald-400 font-bold">user@healthtracker:~$</span> text-parse "100g raw chana"
                    </div>
                    <div className="space-y-3 mt-4 text-[11px] font-medium text-slate-300 animate-fade-in-up delay-200">
                      <p className="text-amber-300 font-bold flex items-center gap-2">
                        <Check className="w-3.5 h-3.5" /> ingredient recognized: "Chana raw / Chickpeas"
                      </p>
                      <div className="pl-5 space-y-2 border-l border-slate-700 ml-1.5 mt-2">
                        <p>• Weight estimated: <span className="text-white">100 grams</span></p>
                        <p>• Energy: <span className="text-white">364 kcal</span></p>
                        <p>• Protein: <span className="text-emerald-400">19g (High ratio)</span></p>
                        <p>• Carbohydrates: <span className="text-amber-400">61g</span></p>
                        <p>• Fat: <span className="text-rose-400">6g</span></p>
                      </div>
                      <p className="text-emerald-400 mt-4 font-bold flex items-center gap-2 bg-emerald-900/20 p-3 rounded-lg border border-emerald-900/50">
                        <ArrowRight className="w-4 h-4" /> Result preview prepared. Option to save provided to authenticated diary.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* TESTIMONIALS SECTION */}
            <section className="py-16 px-6 max-w-5xl mx-auto text-center space-y-10">
              <div className="space-y-2">
                <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest">Community Love</span>
                <h2 className="text-3xl font-black text-slate-900 tracking-tight">Loved by Active People</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
                <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
                  <p className="text-slate-600 text-xs italic leading-relaxed">
                    "Being able to just upload pictures of my lunch instead of searching databases has completely changed the game. The nutrition breakdown is surprisingly precise."
                  </p>
                  <div className="flex items-center space-x-3 pt-2">
                    <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center font-bold text-slate-700 text-xs">SM</div>
                    <div>
                      <h4 className="font-bold text-xs text-slate-800">Sarah Mitchell</h4>
                      <p className="text-[10px] text-slate-400">Marathon Trainee</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
                  <p className="text-slate-600 text-xs italic leading-relaxed">
                    "I simply type '100g raw chana' or 'whey shake with milk' and it catalogs my post-workout macros immediately. It takes less than 3 seconds. Incredible product."
                  </p>
                  <div className="flex items-center space-x-3 pt-2">
                    <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center font-bold text-slate-700 text-xs">RK</div>
                    <div>
                      <h4 className="font-bold text-xs text-slate-800">Rohan Kapoor</h4>
                      <p className="text-[10px] text-slate-400">Fitness Enthusiast</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
                  <p className="text-slate-600 text-xs italic leading-relaxed">
                    "The hydration companion keeps me aligned all day, and I love the analytics graphs. Everything is fast, responsive, and has zero advertising clutter."
                  </p>
                  <div className="flex items-center space-x-3 pt-2">
                    <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center font-bold text-slate-700 text-xs">DL</div>
                    <div>
                      <h4 className="font-bold text-xs text-slate-800">Diana Lawson</h4>
                      <p className="text-[10px] text-slate-400">Nutrition Consultant</p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* INTUATIVE FAQ ACCORDION */}
            <section className="bg-slate-100/50 py-16 px-6 border-t border-slate-200/50">
              <div className="max-w-3xl mx-auto space-y-8 text-center">
                <div className="space-y-2">
                  <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest">Help & Info</span>
                  <h2 className="text-3xl font-black text-slate-900 tracking-tight">Frequently Asked Questions</h2>
                </div>

                <div className="space-y-4 text-left">
                  <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
                    <h4 className="font-bold text-slate-800 text-sm">How accurate is the AI scanner?</h4>
                    <p className="text-slate-500 text-xs mt-2 leading-relaxed">
                      Our platform employs the state-of-the-art Gemini 3.5 Flash model. While it estimates ingredients with extreme dietetic consistency, it's designed to assist your daily tracking, not act as medical advice.
                    </p>
                  </div>
                  <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
                    <h4 className="font-bold text-slate-800 text-sm">Is my logging profile kept private?</h4>
                    <p className="text-slate-500 text-xs mt-2 leading-relaxed">
                      Yes. We support multi-user isolation. Your meal scans, logs, and targets are entirely secured to your unique email credentials.
                    </p>
                  </div>
                  <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
                    <h4 className="font-bold text-slate-800 text-sm">Can I adjust my daily macronutrient goals?</h4>
                    <p className="text-slate-500 text-xs mt-2 leading-relaxed">
                      Absolutely. Inside the "Goals & Settings" panel, you can set custom daily calorie and macronutrient targets. Your progress rings update in real-time.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* PRICING SECTION */}
            <section className="bg-slate-50 border-t border-slate-100 py-16 px-6" id="pricing_section">
              <div className="max-w-4xl mx-auto space-y-10 text-center">
                <div className="space-y-2">
                  <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest">Simple, Transparent Pricing</span>
                  <h2 className="text-3xl font-black text-slate-900 tracking-tight">Invest in Your Health</h2>
                  <p className="text-slate-500 text-xs max-w-md mx-auto leading-relaxed">
                    Start tracking your nutrition for free, or unlock advanced machine learning coaches to optimize your athletic milestones.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch max-w-3xl mx-auto pt-4">
                  {/* Free Plan */}
                  <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-between text-left space-y-6 relative overflow-hidden">
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Starter Plan</span>
                        <h3 className="text-lg font-black text-slate-800">Basic Tier</h3>
                      </div>
                      <div className="text-3xl font-black text-slate-900 flex items-baseline">
                        <span>₹0</span>
                        <span className="text-xs text-slate-400 font-bold ml-1">Free Forever</span>
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Essential features to start tracking calories, hydration, and active daily steps manually or with standard text logs.
                      </p>
                      
                      <div className="border-t border-slate-100 pt-4 space-y-2.5">
                        <div className="flex items-center gap-2 text-xs text-slate-600">
                          <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                          <span>AI natural language parser (5 logs/day)</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-600">
                          <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                          <span>Interactive fluid hydration log</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-600">
                          <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                          <span>Standard 7-day progress logs</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-300">
                          <X className="w-4 h-4 text-slate-300 shrink-0" />
                          <span className="line-through">Multimodal Plate Vision scanner</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-300">
                          <X className="w-4 h-4 text-slate-300 shrink-0" />
                          <span className="line-through">Sports dietitian meal plan engine</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (isSignedIn) {
                          setActiveTab('dashboard');
                        } else {
                          setLandingSection('auth');
                          setIsSignUp(true);
                          setAuthError(null);
                        }
                      }}
                      className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition cursor-pointer text-center"
                    >
                      {isSignedIn ? 'Go to Dashboard' : 'Get Started for Free'}
                    </button>
                  </div>

                  {/* Pro Plan */}
                  <div className="bg-white p-8 rounded-3xl border-2 border-emerald-500 shadow-md flex flex-col justify-between text-left space-y-6 relative overflow-hidden">
                    <div className="absolute top-0 right-0 bg-emerald-500 text-white text-[9px] font-black uppercase px-3 py-1 rounded-bl-xl tracking-wider">
                      Best Value
                    </div>
                    
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-emerald-600">
                          <Crown className="w-4 h-4 text-amber-500 fill-amber-500" />
                          <span className="text-[10px] font-extrabold uppercase tracking-wider">Elite Tier</span>
                        </div>
                        <h3 className="text-lg font-black text-slate-800">Premium Pro</h3>
                      </div>
                      <div className="text-3xl font-black text-slate-900 flex items-baseline">
                        <span>₹499</span>
                        <span className="text-xs text-slate-400 font-bold ml-1">One-time payment</span>
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Unlocks full multimodal AI potential, personal dietitian coaching engines, and unlimited database storage vaults.
                      </p>
                      
                      <div className="border-t border-slate-100 pt-4 space-y-2.5">
                        <div className="flex items-center gap-2 text-xs text-slate-600">
                          <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                          <span className="font-semibold">Unlimited vision plate scans</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-600">
                          <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                          <span className="font-semibold">Interactive custom meal planners</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-600">
                          <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                          <span>Advanced sports dietetics simulator</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-600">
                          <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                          <span>Unlimited meal & fluid history vaults</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-600">
                          <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                          <span>Exclusive 24/7 Priority Support</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (isSignedIn) {
                          setShowPremiumModal(true);
                        } else {
                          setLandingSection('auth');
                          setIsSignUp(true);
                          setAuthError('Create your free account first to proceed to Premium payment!');
                        }
                      }}
                      className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-500/20 transition cursor-pointer text-center"
                    >
                      {isSignedIn ? 'Upgrade to Pro Now' : 'Join Premium Pro'}
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* 2. ABOUT US & ARCHITECTURE */}
        {landingSection === 'about' && (
          <section className="py-16 px-6 max-w-4xl mx-auto flex-grow space-y-12 animate-fade-in text-left">
            <div className="space-y-4 border-b border-slate-200 pb-6">
              <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest">About the Application</span>
              <h1 className="text-3xl md:text-5xl font-black text-slate-900 tracking-tight">What is HealthTracker?</h1>
              <p className="text-slate-600 text-sm leading-relaxed max-w-2xl">
                HealthTracker is an intelligent, frictionless daily wellness companion designed to simplify how you monitor nutrition, macros, and hydration. We replace traditional, tedious search-and-select databases with state-of-the-art multimodal artificial intelligence, letting you log meals naturally in seconds.
              </p>
            </div>

            {/* KEY FEATURES */}
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-500" />
                Key Features
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-2">
                  <div className="bg-emerald-50 text-emerald-600 p-2 rounded-xl inline-block">
                    <Camera className="w-4 h-4" />
                  </div>
                  <h3 className="font-extrabold text-slate-800 text-sm">AI Multimodal Plate Scanner</h3>
                  <p className="text-slate-500 text-xs leading-relaxed">
                    Simply photograph your meal. The advanced vision capability identifies ingredients, estimates portions, and maps total calories, proteins, carbohydrates, and fats in real-time.
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-2">
                  <div className="bg-emerald-50 text-emerald-600 p-2 rounded-xl inline-block">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <h3 className="font-extrabold text-slate-800 text-sm">Natural Language Quick-Logger</h3>
                  <p className="text-slate-500 text-xs leading-relaxed">
                    Type or paste plain text descriptions (e.g., "100g raw chickpeas, two boiled eggs, and a medium glass of milk"). Our parser extracts nutritional quantities with high accuracy.
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-2">
                  <div className="bg-blue-50 text-blue-600 p-2 rounded-xl inline-block">
                    <Droplet className="w-4 h-4" />
                  </div>
                  <h3 className="font-extrabold text-slate-800 text-sm">Smart Hydration Companion</h3>
                  <p className="text-slate-500 text-xs leading-relaxed">
                    Log fluid intake instantly with preset values or custom entries. Keep track of your daily hydration goal with real-time progress meters.
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-2">
                  <div className="bg-amber-50 text-amber-600 p-2 rounded-xl inline-block">
                    <BarChart2 className="w-4 h-4" />
                  </div>
                  <h3 className="font-extrabold text-slate-800 text-sm">Interactive Visual Analytics</h3>
                  <p className="text-slate-500 text-xs leading-relaxed">
                    Monitor your 7-day habits through beautifully rendered charts. Compare daily calorie and water consumption directly with your defined health requirements.
                  </p>
                </div>
              </div>
            </div>

            {/* HOW IT WORKS */}
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Activity className="w-5 h-5 text-emerald-500" />
                How It Works
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-2 relative">
                  <span className="absolute top-4 right-4 text-3xl font-black text-slate-200/80">1</span>
                  <h3 className="font-extrabold text-slate-800 text-sm">Input Your Meal</h3>
                  <p className="text-slate-500 text-xs leading-relaxed">
                    Log manually, type a plain English phrase, or upload a plate snapshot from your camera or gallery.
                  </p>
                </div>

                <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-2 relative">
                  <span className="absolute top-4 right-4 text-3xl font-black text-slate-200/80">2</span>
                  <h3 className="font-extrabold text-slate-800 text-sm">Instant AI Decomposition</h3>
                  <p className="text-slate-500 text-xs leading-relaxed">
                    The platform's neural parser reads ingredients, calculates estimated weights, and evaluates macronutrient constituents.
                  </p>
                </div>

                <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-2 relative">
                  <span className="absolute top-4 right-4 text-3xl font-black text-slate-200/80">3</span>
                  <h3 className="font-extrabold text-slate-800 text-sm">Save & Track</h3>
                  <p className="text-slate-500 text-xs leading-relaxed">
                    The entry is indexed instantly in your authenticated historical vaults, populating your dashboards and analytics trends.
                  </p>
                </div>
              </div>
            </div>

            {/* EXPORT FUNCTIONALITY & PORTABILITY */}
            <div className="bg-slate-900 text-slate-100 p-6 rounded-3xl space-y-4 shadow-xl">
              <h2 className="text-base font-black text-white flex items-center gap-2 pb-2 border-b border-white/10">
                <Download className="w-5 h-5 text-emerald-400" />
                Full Data Portability & Export
              </h2>
              <p className="text-slate-300 text-xs leading-relaxed">
                At HealthTracker, we strongly believe that your personal health metrics belong to you. Your wellness records should never be trapped inside a closed garden. We provide seamless, integrated file extraction controls:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-2">
                <div className="space-y-1">
                  <span className="font-bold text-emerald-400 block">📊 CSV Format Exports:</span>
                  <p className="text-slate-400 text-[11px] leading-relaxed">
                    Download complete spreadsheets of your logged food logs, meal periods, caloric weights, and proteins with one click.
                  </p>
                </div>
                <div className="space-y-1">
                  <span className="font-bold text-sky-400 block">🩺 Clinician & Coach Ready:</span>
                  <p className="text-slate-400 text-[11px] leading-relaxed">
                    Easily print, share, or import your data logs into popular health engines or send structured journals straight to your personal nutritionist.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-4 text-center">
              <button
                onClick={() => { setLandingSection('auth'); setIsSignUp(true); setAuthError(null); }}
                className="px-8 py-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-bold transition shadow-lg inline-block cursor-pointer"
              >
                Create your Account Now
              </button>
            </div>
          </section>
        )}

        {/* 3. AUTHENTICATION (SIGN UP & LOGIN) */}
        {landingSection === 'auth' && (
          <section className="flex-grow flex items-center justify-center py-16 px-6 animate-fade-in">
            <div className="flex justify-center w-full">
              {isSignUp ? <SignUp routing="hash" signInUrl="#signIn" /> : <SignIn routing="hash" signUpUrl="#signUp" />}
            </div>
          </section>
        )}

        {/* LANDING FOOTER */}
        <footer className="bg-slate-900 text-slate-400 py-10 px-6 border-t border-slate-800 mt-auto">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-xs">
            <div className="flex items-center space-x-2.5">
              <Apple className="w-4 h-4 text-emerald-400" />
              <span className="font-bold text-slate-200">HealthTracker Companion</span>
            </div>
            <div>
              &copy; {new Date().getFullYear()} HealthTracker AI. Powered by Gemini 3.5 & MongoDB. All rights reserved.
            </div>
          </div>
        </footer>
      </div>
    );
  };

  if (!clerkLoaded) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 transition-colors" style={{ backgroundColor: 'var(--bg-primary)' }}>
        <div className="flex flex-col items-center space-y-6 animate-scale-in">
          <div className="relative">
            <div className="w-20 h-20 rounded-full border-4 border-emerald-500 border-t-transparent animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center">
              <Activity className="w-8 h-8 text-emerald-500" />
            </div>
          </div>
          <div className="text-center space-y-1">
            <h2 className="text-lg font-black" style={{ color: 'var(--text-primary)' }}>HealthTracker<span className="text-emerald-500">AI</span></h2>
            <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Initializing...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!isSignedIn) {
    return renderLandingPage();
  }

  if (loading && !dashboard) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 transition-colors" style={{ backgroundColor: 'var(--bg-primary)' }}>
        <div className="flex flex-col items-center space-y-6 animate-scale-in">
          <div className="relative">
            <div className="w-20 h-20 rounded-full border-4 border-emerald-500 border-t-transparent animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center">
              <Activity className="w-8 h-8 text-emerald-500" />
            </div>
          </div>
          <div className="text-center space-y-1">
            <h2 className="text-lg font-black" style={{ color: 'var(--text-primary)' }}>HealthTracker<span className="text-emerald-500">AI</span></h2>
            <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Loading your wellness data...</p>
          </div>
          <div className="flex gap-1.5">
            {[0,1,2].map(i => (
              <div key={i} className="w-2 h-2 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: `${i * 150}ms` }} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Derived dashboard variables
  const totals = dashboard?.totals || { calories: 0, protein: 0, carbs: 0, fat: 0, water: 0 };
  const goals = dashboard?.goals || { calories: 2000, protein: 130, carbs: 250, fat: 65, water: 2500 };
  
  const pctCal = Math.min(Math.round((totals.calories / goals.calories) * 100), 100);
  const pctProt = Math.min(Math.round((totals.protein / goals.protein) * 100), 100);
  const pctCarb = Math.min(Math.round((totals.carbs / goals.carbs) * 100), 100);
  const pctFat = Math.min(Math.round((totals.fat / goals.fat) * 100), 100);
  const pctWater = Math.min(Math.round((totals.water / goals.water) * 100), 100);

  const caloriesRemaining = Math.max(goals.calories - totals.calories, 0);

  return (
    <div className="min-h-screen flex flex-col font-sans transition-colors duration-300" style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }} id="healthtracker_app">
      {/* HEADER BAR */}
      <header className="sticky top-0 z-40 px-6 py-3 transition-all duration-300" style={{ background: 'var(--navbar-bg)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', borderBottom: '1px solid var(--border-secondary)' }} id="main_header">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="relative">
              <div className="bg-gradient-to-br from-emerald-400 to-emerald-600 text-white p-2.5 rounded-2xl shadow-lg shadow-emerald-500/25 btn-magnetic">
                <Activity className="w-6 h-6" />
              </div>
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-400 rounded-full animate-ping opacity-75" />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight" style={{ color: 'var(--text-primary)' }}>HealthTracker<span className="text-emerald-500">AI</span></h1>
              <p className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>Nutrition & Wellness Companion</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors" style={{ backgroundColor: 'var(--bg-tertiary)', borderColor: 'var(--border-primary)', color: 'var(--text-secondary)' }}>
              <Database className="w-3 h-3" />
              <span>{dbStatus.database === 'mongodb_atlas' ? 'Atlas' : 'Local'}</span>
              <span className={`w-1.5 h-1.5 rounded-full ${dbStatus.database === 'mongodb_atlas' ? 'bg-green-500' : 'bg-amber-400 animate-ping'}`} />
            </div>

            <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border" style={{ backgroundColor: 'var(--accent-light)', borderColor: 'var(--accent-glow)', color: 'var(--accent)' }}>
              <Sparkles className="w-3 h-3 animate-spin" style={{ animationDuration: '6s' }} />
              <span>Gemini {dbStatus.geminiActive ? 'On' : 'Off'}</span>
              <span className={`w-1.5 h-1.5 rounded-full ${dbStatus.geminiActive ? 'bg-green-500' : 'bg-red-500'}`} />
            </div>

            {/* Dark mode toggle */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded-xl border transition-all duration-300 btn-magnetic"
              style={{ backgroundColor: 'var(--bg-tertiary)', borderColor: 'var(--border-primary)', color: 'var(--text-secondary)' }}
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              onClick={handleRefresh}
              disabled={loading}
              className="p-2 rounded-xl border transition-all duration-300 btn-magnetic"
              style={{ backgroundColor: 'var(--bg-tertiary)', borderColor: 'var(--border-primary)', color: 'var(--text-secondary)' }}
              title="Sync Database"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-500' : ''}`} />
            </button>
          </div>
        </div>
      </header>

      {/* TOP TABS NAVBAR STYLE */}
      <div className="sticky z-30 border-b transition-colors duration-300" style={{ top: '57px', background: 'var(--navbar-bg)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', borderColor: 'var(--border-primary)' }} id="top_tabs_navbar">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between">
            <div className="flex space-x-1 overflow-x-auto py-2 no-scrollbar scroll-smooth flex-grow min-w-0 mr-4">
              {[
                { id: 'dashboard', icon: Activity, label: 'Dashboard' },
                { id: 'scanner', icon: Camera, label: 'Plate Scanner', onClick: () => setScanResult(null) },
                { id: 'text-analysis', icon: Sparkles, label: 'Text Logger' },
                { id: 'meal-plan', icon: Calendar, label: '7-Day Plan', badge: 'Pro' },
                { id: 'analytics', icon: BarChart2, label: 'Trends' },
                { id: 'history', icon: History, label: 'History' },
                { id: 'settings', icon: Settings, label: 'Settings' },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => { setActiveTab(tab.id as any); tab.onClick?.(); }}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-xl font-bold transition-all duration-200 text-xs sm:text-sm whitespace-nowrap btn-magnetic ${
                    activeTab === tab.id
                      ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
                      : 'hover:bg-emerald-500/10 hover:text-emerald-500'
                  }`}
                  style={activeTab !== tab.id ? { color: 'var(--text-secondary)' } : {}}
                >
                  <tab.icon className="w-4 h-4" />
                  <span className="flex items-center gap-1">
                    {tab.label}
                    {tab.badge && <span className="bg-orange-500 text-white text-[8px] px-1.5 py-0.5 rounded-full uppercase font-extrabold tracking-wider animate-pulse">{tab.badge}</span>}
                  </span>
                </button>
              ))}
            </div>

            {/* Premium Indicator / Upgrade Button + Dark Mode */}
            <div className="flex items-center shrink-0 gap-1 sm:gap-2">
              {userPremium ? (
                <span className="bg-gradient-to-r from-amber-400 to-orange-400 text-white text-[10px] sm:text-xs px-3 py-1.5 rounded-xl font-black flex items-center gap-1 shadow-md shadow-amber-400/20">
                  <Crown className="w-3 h-3 fill-white" />
                  <span className="hidden min-[400px]:inline">Pro Active</span>
                </span>
              ) : (
                <button
                  onClick={() => setShowPremiumModal(true)}
                  className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white text-[10px] sm:text-xs px-2 sm:px-3 py-1.5 rounded-xl font-extrabold flex items-center gap-1 shadow-md shadow-orange-500/20 cursor-pointer whitespace-nowrap btn-magnetic transition-all"
                >
                  <Crown className="w-3 h-3 fill-white" />
                  <span className="hidden min-[400px]:inline">Go Pro</span>
                </button>
              )}

              <button
                onClick={handleLogout}
                className="p-1.5 rounded-xl transition font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap hover:bg-rose-500/10"
                style={{ color: 'var(--text-muted)' }}
                title="Sign Out"
              >
                <LogOut className="w-4 h-4 text-rose-500" />
                <span className="hidden sm:inline text-rose-500">Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </div>


      {/* CORE FRAMEWORK FULL WIDTH MAIN */}
      <main className="flex-grow max-w-7xl w-full mx-auto p-4 md:p-6" id="main_content_area">
        <section className="w-full flex flex-col space-y-6" id="dashboard_panel">
          
          {/* 1. TODAY'S DASHBOARD & WATER LOGS */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6 animate-fade-in-up">
              
              {/* STREAK & WELCOME BANNER */}
              <div className="relative overflow-hidden rounded-3xl p-6 shadow-xl" id="dashboard_welcome_banner" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 40%, #064e3b 100%)' }}>
                {/* Floating animated SVGs */}
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                  <svg className="absolute right-6 top-4 w-20 h-20 opacity-10 svg-float-1" viewBox="0 0 80 80" fill="none">
                    <path d="M40 10 C28 22 14 28 14 42 C14 56 26 68 40 68 C54 68 66 56 66 42 C66 28 52 22 40 10Z" fill="#10b981"/>
                  </svg>
                  <svg className="absolute left-8 bottom-4 w-14 h-14 opacity-8 svg-float-2" viewBox="0 0 60 60">
                    <circle cx="30" cy="30" r="26" stroke="#f59e0b" strokeWidth="2" fill="none"/>
                    <circle cx="30" cy="30" r="16" fill="#f59e0b" opacity="0.3"/>
                  </svg>
                  <svg className="absolute right-32 bottom-2 w-10 h-10 opacity-10 svg-float-3" viewBox="0 0 50 50">
                    <path d="M25 5 L31 19 L47 19 L34 29 L39 44 L25 35 L11 44 L16 29 L3 19 L19 19 Z" fill="#3b82f6" opacity="0.5"/>
                  </svg>
                  <div className="absolute top-0 right-0 w-80 h-80 rounded-full opacity-5" style={{ background: 'radial-gradient(circle, #10b981 0%, transparent 70%)', transform: 'translate(30%, -30%)' }} />
                </div>

                <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="animate-fade-in-left">
                    <span className="bg-emerald-500/20 text-emerald-300 text-xs px-3 py-1 rounded-full font-bold uppercase tracking-wider inline-flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                      Welcome back, {dashboard?.user?.name || 'Guest'}
                    </span>
                    <h2 className="text-3xl font-extrabold mt-2 tracking-tight text-white">Fuel Your Body <span style={{ background: 'linear-gradient(135deg, #34d399, #10b981)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>Intelligently</span></h2>
                    <p className="text-slate-300 text-sm mt-1">Upload plate pictures or log manual water to hit your goals today!</p>
                    <div className="flex items-center gap-3 mt-3">
                      <div className="flex items-center gap-1.5 text-xs text-slate-400">
                        <Flame className="w-3.5 h-3.5 text-orange-400" />
                        <span>{totals.calories} kcal today</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-400">
                        <Droplet className="w-3.5 h-3.5 text-blue-400" />
                        <span>{totals.water} ml hydrated</span>
                      </div>
                    </div>
                  </div>
                  <div className="glass rounded-2xl px-5 py-4 flex items-center space-x-4 border border-white/10 shadow-lg animate-fade-in-right">
                    <div className="relative">
                      <span className="text-4xl">🔥</span>
                      <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-orange-400 rounded-full animate-ping" />
                    </div>
                    <div>
                      <div className="text-2xl font-bold text-white">{dashboard?.streak || 0} Days</div>
                      <div className="text-xs text-slate-300 font-semibold uppercase tracking-wider">Logging Streak</div>
                      <div className="flex gap-1 mt-1">
                        {Array.from({ length: Math.min(dashboard?.streak || 0, 7) }).map((_, i) => (
                          <div key={i} className="w-2 h-2 rounded-full bg-emerald-400" style={{ opacity: 0.5 + (i / 7) * 0.5 }} />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* CALORIE HERO PROGRESS PANEL */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                
                {/* CALORIE RINGS (8 columns) */}
                <div className="rounded-3xl p-6 shadow-md border md:col-span-7 flex flex-col md:flex-row items-center gap-6 scroll-reveal transition-colors duration-300" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-primary)' }} id="calorie_meter">
                  {/* Circular Calorie Progress Widget */}
                  <div className="relative w-40 h-40 shrink-0">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle
                        cx="80"
                        cy="80"
                        r="68"
                        strokeWidth="14"
                        fill="transparent"
                        style={{ stroke: 'var(--bg-tertiary)' }}
                      />
                      <circle
                        cx="80"
                        cy="80"
                        r="68"
                        className="stroke-emerald-500 progress-ring-circle"
                        strokeWidth="14"
                        fill="transparent"
                        strokeDasharray={427}
                        strokeDashoffset={427 - (427 * pctCal) / 100}
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <Flame className="w-6 h-6 text-orange-500 animate-bounce" />
                      <span className="text-2xl font-extrabold tracking-tight mt-1" style={{ color: 'var(--text-primary)' }}>{totals.calories}</span>
                      <span className="text-[10px] uppercase font-bold tracking-wider" style={{ color: 'var(--text-muted)' }}>kcal consumed</span>
                    </div>
                  </div>

                  {/* Summary labels */}
                  <div className="flex-grow space-y-3 w-full">
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Daily Calorie Target</h3>
                      <p className="text-3xl font-extrabold mt-1" style={{ color: 'var(--text-primary)' }}>{goals.calories} <span className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>kcal</span></p>
                    </div>
                    
                    <div className="h-px" style={{ backgroundColor: 'var(--border-secondary)' }} />

                    <div className="flex justify-between items-center text-sm">
                      <div>
                        <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Remaining</div>
                        <div className="text-lg font-bold mt-0.5" style={{ color: 'var(--text-primary)' }}>{caloriesRemaining} kcal</div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Logged Today</div>
                        <div className="text-lg font-bold text-emerald-500 mt-0.5">{dashboard?.mealsCountToday || 0} meals</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ANIMATED WATER CUP (5 columns) */}
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 md:col-span-5 flex flex-col items-center justify-between" id="water_meter">
                  <div className="w-full flex justify-between items-center border-b border-slate-50 pb-3">
                    <span className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                      <Droplet className="w-4 h-4 text-blue-500" />
                      Hydration Glass
                    </span>
                    <span className="text-xs bg-blue-50 text-blue-600 font-bold px-2 py-0.5 rounded-full">
                      {totals.water} / {goals.water} ml
                    </span>
                  </div>

                  {/* CUSTOM ANIMATED WATER GLASS CONTAINER */}
                  <div className="relative w-24 h-32 my-4 border-4 border-slate-300 rounded-b-3xl rounded-t-lg overflow-hidden shadow-inner bg-slate-50/50 flex items-end">
                    {/* Water Level Fills Up with keyframes */}
                    <div 
                      className="w-full bg-gradient-to-t from-blue-500 to-sky-400 transition-all duration-1000 ease-out waves"
                      style={{ height: `${pctWater}%` }}
                    />
                    {/* Inner percentage text overlay */}
                    <div className="absolute inset-0 flex items-center justify-center font-black text-slate-600/30 text-lg">
                      {pctWater}%
                    </div>
                  </div>

                  {/* Preset Water logging buttons */}
                  <div className="w-full">
                    <div className="grid grid-cols-4 gap-1.5">
                      {[200, 300, 500, 1000].map((vol) => (
                        <button
                          key={vol}
                          onClick={() => handleLogWater(vol)}
                          disabled={loggingWater}
                          className="py-1 px-1 bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-bold hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transition duration-150"
                        >
                          +{vol}
                        </button>
                      ))}
                    </div>

                    <div className="flex mt-3 gap-2">
                      <input
                        type="number"
                        placeholder="Custom ml..."
                        value={customWaterMl}
                        onChange={(e) => setCustomWaterMl(e.target.value)}
                        className="w-full text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                      />
                      <button
                        onClick={() => {
                          const val = parseInt(customWaterMl);
                          if (val > 0) handleLogWater(val);
                        }}
                        disabled={loggingWater || !customWaterMl}
                        className="px-3 py-1.5 bg-blue-500 text-white rounded-lg text-xs font-bold hover:bg-blue-600 transition shrink-0"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* QUICK AI TEXT LOG ACTION CARD */}
              <div className="rounded-3xl p-5 flex flex-col md:flex-row items-center justify-between gap-4 scroll-reveal transition-all duration-300" style={{ background: 'linear-gradient(135deg, var(--accent-light) 0%, var(--bg-tertiary) 100%)', border: '1px solid var(--accent-glow)' }}>
                <div className="flex items-center space-x-3 text-left">
                  <div className="bg-gradient-to-br from-emerald-400 to-emerald-600 text-white p-2.5 rounded-2xl shrink-0 shadow-md shadow-emerald-500/20">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-sm" style={{ color: 'var(--text-primary)' }}>Quick Add: Try AI Natural Text Parser</h4>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>Simply type or paste plain-text like "100 grams chana raw & 2 boiled eggs" to analyze and log instantly.</p>
                  </div>
                </div>
                <button
                  onClick={() => setActiveTab('text-analysis')}
                  className="px-5 py-2.5 text-white rounded-xl text-xs font-bold shrink-0 transition-all btn-magnetic flex items-center gap-1.5 shadow-md cursor-pointer"
                  style={{ background: 'linear-gradient(135deg, #1e293b, #0f172a)' }}
                >
                  <span>Open Text Log</span>
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* THREE MACRONUTRIENT PROGRESS SLIDERS */}
              <div className="rounded-3xl p-6 shadow-md border scroll-reveal transition-colors duration-300" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-primary)' }} id="macro_sliders">
                <h3 className="text-sm font-bold uppercase tracking-wider mb-5 pb-3 border-b flex items-center gap-2" style={{ color: 'var(--text-primary)', borderColor: 'var(--border-secondary)' }}>
                  <TrendingUp className="w-4 h-4 text-emerald-500" />
                  Macro Breakdown Progress
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {[
                    { label: 'Protein', color: 'from-emerald-400 to-emerald-600', pct: pctProt, val: totals.protein, goal: goals.protein },
                    { label: 'Carbohydrates', color: 'from-amber-400 to-amber-600', pct: pctCarb, val: totals.carbs, goal: goals.carbs },
                    { label: 'Fat', color: 'from-rose-400 to-rose-600', pct: pctFat, val: totals.fat, goal: goals.fat },
                  ].map(macro => (
                    <div key={macro.label} className="space-y-2 group">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                          <span className={`w-2.5 h-2.5 rounded-full bg-gradient-to-br ${macro.color} group-hover:scale-125 transition-transform`} />
                          {macro.label}
                        </span>
                        <span className="font-semibold" style={{ color: 'var(--text-secondary)' }}>
                          {macro.val}g / {macro.goal}g
                        </span>
                      </div>
                      <div className="w-full h-3 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-tertiary)' }}>
                        <div
                          className={`h-full rounded-full macro-bar-fill bg-gradient-to-r ${macro.color} shadow-sm transition-all duration-1000`}
                          data-pct={macro.pct}
                          style={{ width: `${macro.pct}%` }}
                        />
                      </div>
                      <div className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
                        {macro.goal - macro.val > 0 ? `${macro.goal - macro.val}g remaining` : '🎯 Goal reached!'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* BMI, WEIGHT GOALS & STEP TRACKER SECTION */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                {/* BMI & Profile Card (7 columns) */}
                <div className="rounded-3xl p-6 shadow-md border md:col-span-7 flex flex-col space-y-4 scroll-reveal transition-colors duration-300" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-primary)' }} id="bmi_weight_card">
                  <div className="flex justify-between items-center pb-2 border-b" style={{ borderColor: 'var(--border-secondary)' }}>
                    <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                      <span>📊</span> Body Composition & Weight Goals
                    </h3>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider" style={{ backgroundColor: 'var(--accent-light)', color: 'var(--accent)' }}>
                      {objective === 'maintain_recomp' ? 'Muscle Recomp' : objective === 'lose_weight' ? 'Fat Loss' : 'Clean Bulk'}
                    </span>
                  </div>

                  {/* BMI Calculation & Scale */}
                  {(() => {
                    const heightInM = height / 100;
                    const bmi = heightInM > 0 ? (currentWeight / (heightInM * heightInM)).toFixed(1) : '0.0';
                    const bmiNum = parseFloat(bmi);
                    let category = 'Normal';
                    let bmiColor = 'text-green-500 bg-green-50 border-green-200';
                    let scaleOffset = '45%'; // approximate center
                    
                    if (bmiNum < 18.5) {
                      category = 'Underweight';
                      bmiColor = 'text-amber-500 bg-amber-50 border-amber-200';
                      scaleOffset = '15%';
                    } else if (bmiNum >= 18.5 && bmiNum < 25) {
                      category = 'Healthy';
                      bmiColor = 'text-emerald-500 bg-emerald-50 border-emerald-200';
                      scaleOffset = '40%';
                    } else if (bmiNum >= 25 && bmiNum < 30) {
                      category = 'Overweight';
                      bmiColor = 'text-orange-500 bg-orange-50 border-orange-200';
                      scaleOffset = '68%';
                    } else {
                      category = 'Obese';
                      bmiColor = 'text-red-500 bg-red-50 border-red-200';
                      scaleOffset = '90%';
                    }

                    const weightDiff = (currentWeight - targetWeight).toFixed(1);
                    const weightDiffNum = parseFloat(weightDiff);

                    return (
                      <div className="space-y-4">
                        {/* Display BMI */}
                        <div className="grid grid-cols-2 gap-4 items-center bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                          <div>
                            <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Your Body Mass Index (BMI)</div>
                            <div className="text-3xl font-black text-slate-900 mt-1">{bmi}</div>
                            <div className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full border mt-2 ${bmiColor}`}>
                              {category} Weight
                            </div>
                          </div>
                          
                          <div className="text-right border-l border-slate-100 pl-4">
                            <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Weight Goal Tracker</div>
                            <div className="text-xl font-bold text-slate-900 mt-1">
                              {weightDiffNum === 0 ? 'At Target!' : `${Math.abs(weightDiffNum)} kg`}
                            </div>
                            <div className="text-[10px] text-slate-500 font-semibold mt-1">
                              {weightDiffNum > 0 ? 'to lose for target' : weightDiffNum < 0 ? 'to gain for target' : 'Perfect Weight Maintenance'}
                            </div>
                          </div>
                        </div>

                        {/* BMI Progress bar */}
                        <div className="space-y-1.5 relative pt-1">
                          <div className="h-2.5 w-full bg-slate-100 rounded-full flex overflow-hidden">
                            <div className="w-[18.5%] bg-amber-400" title="Underweight < 18.5" />
                            <div className="w-[25%] bg-emerald-500" title="Healthy 18.5 - 24.9" />
                            <div className="w-[20%] bg-orange-500" title="Overweight 25 - 29.9" />
                            <div className="w-[36.5%] bg-red-500" title="Obese >= 30" />
                          </div>
                          {/* Indicator pointer */}
                          <div 
                            className="absolute -top-1 w-3 h-3 bg-slate-900 rounded-full border-2 border-white shadow-md transition-all duration-500"
                            style={{ left: scaleOffset }}
                          />
                          <div className="flex justify-between text-[8px] text-slate-400 font-bold uppercase tracking-wider">
                            <span>15.0</span>
                            <span>18.5 (Normal)</span>
                            <span>25.0 (Over)</span>
                            <span>30.0 (Obese)</span>
                            <span>40.0</span>
                          </div>
                        </div>

                        {/* Interactive adjustments */}
                        <div className="bg-slate-50/20 p-4 rounded-2xl border border-slate-100 space-y-3.5 text-left font-sans">
                          <h4 className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">Configure Personal Stats</h4>
                          
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <div>
                              <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Height (cm)</label>
                              <input 
                                type="number" 
                                className="w-full text-xs font-bold text-slate-800 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                value={height}
                                onChange={(e) => {
                                  const val = Number(e.target.value);
                                  setHeight(val);
                                  handleSaveFitnessProfile({ height: val });
                                }}
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Current (kg)</label>
                              <input 
                                type="number" 
                                className="w-full text-xs font-bold text-slate-800 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                value={currentWeight}
                                onChange={(e) => {
                                  const val = Number(e.target.value);
                                  setCurrentWeight(val);
                                  handleSaveFitnessProfile({ currentWeight: val });
                                }}
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Target (kg)</label>
                              <input 
                                type="number" 
                                className="w-full text-xs font-bold text-slate-800 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                value={targetWeight}
                                onChange={(e) => {
                                  const val = Number(e.target.value);
                                  setTargetWeight(val);
                                  handleSaveFitnessProfile({ targetWeight: val });
                                }}
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Age (yrs)</label>
                              <input 
                                type="number" 
                                className="w-full text-xs font-bold text-slate-800 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                value={age}
                                onChange={(e) => {
                                  const val = Number(e.target.value);
                                  setAge(val);
                                  handleSaveFitnessProfile({ age: val });
                                }}
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                            <div>
                              <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Objective Option</label>
                              <select
                                className="w-full text-xs font-bold text-slate-800 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                value={objective}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setObjective(val);
                                  handleSaveFitnessProfile({ objective: val });
                                }}
                              >
                                <option value="maintain_recomp">Maintain weight & Gain Muscle</option>
                                <option value="lose_weight">Lose fat / Reduce weight</option>
                                <option value="gain_weight">Gain mass / Build size</option>
                              </select>
                            </div>

                            <div>
                              <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Daily Activity Level</label>
                              <select
                                className="w-full text-xs font-bold text-slate-800 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                value={activityLevel}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setActivityLevel(val);
                                  handleSaveFitnessProfile({ activityLevel: val });
                                }}
                              >
                                <option value="sedentary">Sedentary (No Exercise)</option>
                                <option value="light">Lightly Active (1-3 days/wk)</option>
                                <option value="moderate">Moderately Active (3-5 days/wk)</option>
                                <option value="active">Highly Active (Athlete/6+ days)</option>
                              </select>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Daily Steps Tracker (5 columns) */}
                <div className="rounded-3xl p-6 shadow-md border md:col-span-5 flex flex-col items-center justify-between scroll-reveal delay-200 transition-colors duration-300" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-primary)' }} id="steps_tracker_card">
                  <div className="w-full flex justify-between items-center border-b border-slate-50 pb-3">
                    <span className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                      <span>🚶</span> Step Counter & Cardio Goal
                    </span>
                    <span className="text-xs bg-emerald-50 text-emerald-600 font-extrabold px-2.5 py-0.5 rounded-full">
                      {(dailySteps && dailySteps[new Date().toISOString().substring(0, 10)]) || 0} / {stepGoal}
                    </span>
                  </div>

                  {(() => {
                    const todayStr = new Date().toISOString().substring(0, 10);
                    const stepsToday = (dailySteps && dailySteps[todayStr]) || 0;
                    const stepsPct = Math.min(Math.round((stepsToday / stepGoal) * 100), 100);
                    const remainingSteps = Math.max(stepGoal - stepsToday, 0);

                    return (
                      <div className="w-full flex flex-col items-center space-y-4 py-2">
                        {/* Circular step tracker */}
                        <div className="relative w-32 h-32 flex items-center justify-center">
                          <svg className="w-full h-full transform -rotate-90">
                            <circle
                              cx="64"
                              cy="64"
                              r="54"
                              className="stroke-slate-100"
                              strokeWidth="10"
                              fill="transparent"
                            />
                            <circle
                              cx="64"
                              cy="64"
                              r="54"
                              className="stroke-emerald-500 transition-all duration-700 ease-out"
                              strokeWidth="10"
                              fill="transparent"
                              strokeDasharray={339}
                              strokeDashoffset={339 - (339 * stepsPct) / 100}
                              strokeLinecap="round"
                            />
                          </svg>
                          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                            <span className="text-2xl font-black text-slate-900">{stepsToday.toLocaleString()}</span>
                            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Steps Today</span>
                          </div>
                        </div>

                        {/* Feedback & Goal */}
                        <div className="text-center w-full">
                          <p className="text-xs font-semibold text-slate-600">
                            {stepsPct >= 100 ? '🎉 Step Goal Achieved! Phenomenal work!' : `Keep walking! ${remainingSteps.toLocaleString()} steps remaining.`}
                          </p>
                          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-2">
                            <div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: `${stepsPct}%` }} />
                          </div>
                        </div>

                        {/* Log actions */}
                        <div className="w-full space-y-2">
                          <div className="grid grid-cols-3 gap-1.5">
                            {[1000, 2500, 5000].map((stepVal) => (
                              <button
                                key={stepVal}
                                onClick={() => handleLogSteps(stepVal)}
                                className="py-1.5 bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-emerald-600 border border-slate-200 hover:border-emerald-200 rounded-xl text-[10px] font-black transition cursor-pointer"
                              >
                                +{stepVal.toLocaleString()}
                              </button>
                            ))}
                          </div>

                          <div className="flex gap-2">
                            <input 
                              type="number" 
                              placeholder="Add steps..."
                              className="w-full text-xs border border-slate-200 rounded-xl px-2.5 py-1.5 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                              value={customStepsInput}
                              onChange={(e) => setCustomStepsInput(e.target.value)}
                            />
                            <button
                              onClick={() => {
                                const val = parseInt(customStepsInput);
                                if (val > 0) {
                                  handleLogSteps(val);
                                  setCustomStepsInput('');
                                }
                              }}
                              className="px-3 py-1.5 bg-emerald-500 text-white rounded-xl text-xs font-bold hover:bg-emerald-600 transition shrink-0 cursor-pointer"
                            >
                              Log
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* RECENT ACTIVITY & MANUAL TRIGGER */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                
                {/* Daily Meal history logged today (7 columns) */}
                <div className="rounded-3xl p-6 shadow-md border md:col-span-7 flex flex-col space-y-4 scroll-reveal transition-colors duration-300" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-primary)' }} id="recent_today_meals">
                  <div className="flex justify-between items-center pb-2 border-b border-slate-50">
                    <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Logged Meals Today</h3>
                    <button
                      onClick={() => {
                        setActiveTab('scanner');
                        setScanResult(null);
                      }}
                      className="text-xs text-emerald-600 font-bold hover:underline flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Meal
                    </button>
                  </div>

                  {meals.filter(m => m.loggedAt.substring(0, 10) === new Date().toISOString().substring(0, 10)).length === 0 ? (
                    <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
                      <div className="bg-slate-50 text-slate-400 p-3 rounded-full">
                        <Apple className="w-8 h-8 opacity-40" />
                      </div>
                      <p className="text-slate-400 text-xs">No meals logged yet today. Snap a picture of your meal to start!</p>
                    </div>
                  ) : (
                    <div className="space-y-3 overflow-y-auto max-h-[300px] pr-1">
                      {meals
                        .filter(m => m.loggedAt.substring(0, 10) === new Date().toISOString().substring(0, 10))
                        .map((meal) => (
                          <div key={meal.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl border border-slate-100/80">
                            <div className="flex items-center space-x-3">
                              {meal.photoUrl ? (
                                <img src={meal.photoUrl} alt="meal" className="w-12 h-12 rounded-xl object-cover" />
                              ) : (
                                <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-500 flex items-center justify-center font-bold text-xs uppercase">
                                  {meal.mealType[0]}
                                </div>
                              )}
                              <div>
                                <div className="text-xs font-bold text-slate-900">{meal.mealType}</div>
                                <div className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">{meal.briefReasoning}</div>
                                <div className="text-[10px] text-slate-400 font-medium">{new Date(meal.loggedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                              </div>
                            </div>
                            <div className="flex items-center space-x-2">
                              <span className="text-xs font-bold text-slate-800 mr-1">{meal.totalMacros.calories} kcal</span>
                              {confirmDeleteMealId === meal.id ? (
                                <div className="flex items-center space-x-1 animate-fade-in">
                                  <button
                                    onClick={() => handleDeleteMeal(meal.id)}
                                    className="px-2 py-1 bg-rose-500 text-white text-[10px] font-bold rounded-lg hover:bg-rose-600 transition"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    onClick={() => setConfirmDeleteMealId(null)}
                                    className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
                                    title="Cancel"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => {
                                    setConfirmDeleteMealId(meal.id);
                                    setConfirmDeleteWaterId(null);
                                  }}
                                  className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-slate-100 transition"
                                  title="Delete"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>

                {/* Today's Water entries logged list (5 columns) */}
                <div className="rounded-3xl p-6 shadow-md border md:col-span-5 flex flex-col space-y-4 scroll-reveal delay-200 transition-colors duration-300" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-primary)' }} id="recent_today_water">
                  <div className="flex justify-between items-center pb-2 border-b border-slate-50">
                    <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Water Log</h3>
                    <span className="text-xs text-slate-400 font-semibold">{waterLogs.filter(w => w.loggedAt.substring(0, 10) === new Date().toISOString().substring(0, 10)).length} times today</span>
                  </div>

                  {waterLogs.filter(w => w.loggedAt.substring(0, 10) === new Date().toISOString().substring(0, 10)).length === 0 ? (
                    <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
                      <div className="bg-slate-50 text-slate-400 p-3 rounded-full">
                        <Droplet className="w-8 h-8 opacity-40" />
                      </div>
                      <p className="text-slate-400 text-xs">No water logged today. Hydrate!</p>
                    </div>
                  ) : (
                    <div className="space-y-2 overflow-y-auto max-h-[300px] pr-1">
                      {waterLogs
                        .filter(w => w.loggedAt.substring(0, 10) === new Date().toISOString().substring(0, 10))
                        .map((w) => (
                          <div key={w.id} className="flex items-center justify-between px-3 py-2 bg-blue-50/40 rounded-xl border border-blue-100/50">
                            <div className="flex items-center space-x-2.5">
                              <Droplet className="w-3.5 h-3.5 text-blue-500 fill-blue-500" />
                              <span className="text-xs font-bold text-slate-800">{w.amountMl} ml</span>
                            </div>
                            <div className="flex items-center space-x-1.5">
                              <span className="text-[10px] text-slate-400 font-medium mr-1">{new Date(w.loggedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                              {confirmDeleteWaterId === w.id ? (
                                <div className="flex items-center space-x-1 animate-fade-in">
                                  <button
                                    onClick={() => handleDeleteWater(w.id)}
                                    className="px-1.5 py-0.5 bg-rose-500 text-white text-[9px] font-bold rounded hover:bg-rose-600 transition"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    onClick={() => setConfirmDeleteWaterId(null)}
                                    className="p-0.5 text-slate-400 hover:text-slate-600 rounded transition"
                                    title="Cancel"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => {
                                    setConfirmDeleteWaterId(w.id);
                                    setConfirmDeleteMealId(null);
                                  }}
                                  className="p-1 text-slate-400 hover:text-rose-500 rounded-md hover:bg-slate-100 transition"
                                  title="Delete"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 2. AI MEAL SCANNER PANEL */}
          {activeTab === 'scanner' && (
            <div className="rounded-3xl p-6 shadow-md border space-y-6 animate-fade-in-up transition-colors duration-300" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-primary)' }} id="scanner_view">
              <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                    <Camera className="w-5 h-5 text-emerald-500" />
                    AI Plate Nutrition Scanner
                  </h2>
                  <p className="text-xs text-slate-500">Take or upload a photo of your food. Gemini AI will identify the ingredients and estimate nutrition.</p>
                </div>
                <button
                  onClick={() => setShowManualForm(!showManualForm)}
                  className="px-3.5 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-semibold rounded-xl transition"
                >
                  {showManualForm ? 'Back to Scanner' : 'Add Meal Manually'}
                </button>
              </div>

              {/* MANUAL ENTRY FORM TOGGLE */}
              {showManualForm ? (
                <form onSubmit={handleLogMealManual} className="space-y-4 max-w-xl mx-auto" id="manual_form">
                  <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-2">Log Meal Manually</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Meal Name</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Grilled Chicken Salad"
                        value={manualName}
                        onChange={(e) => setManualName(e.target.value)}
                        className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Meal Period</label>
                      <select
                        value={manualMealType}
                        onChange={(e) => setManualMealType(e.target.value)}
                        className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2 bg-white focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                      >
                        <option>Breakfast</option>
                        <option>Lunch</option>
                        <option>Dinner</option>
                        <option>Snack</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Calories (kcal)</label>
                      <input
                        type="number"
                        value={manualCalories}
                        onChange={(e) => setManualCalories(parseInt(e.target.value) || 0)}
                        className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Protein (g)</label>
                      <input
                        type="number"
                        value={manualProtein}
                        onChange={(e) => setManualProtein(parseInt(e.target.value) || 0)}
                        className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Carbs (g)</label>
                      <input
                        type="number"
                        value={manualCarbs}
                        onChange={(e) => setManualCarbs(parseInt(e.target.value) || 0)}
                        className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Fat (g)</label>
                      <input
                        type="number"
                        value={manualFat}
                        onChange={(e) => setManualFat(parseInt(e.target.value) || 0)}
                        className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Short Description / Notes</label>
                    <textarea
                      placeholder="Add any extra notes..."
                      value={manualNotes}
                      onChange={(e) => setManualNotes(e.target.value)}
                      className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2 h-16 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-emerald-500 text-white rounded-xl font-bold text-sm hover:bg-emerald-600 transition"
                  >
                    Log Meal
                  </button>
                </form>
              ) : (
                <div className="space-y-6">
                  {/* TWO-COLUMN GRID: DEMO MEALS vs UPLOADER */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                    
                    {/* DEMO MEAL QUICK-SCAN BUTTONS (5 columns) */}
                    <div className="md:col-span-5 space-y-4">
                      <div className="bg-emerald-50/50 rounded-2xl p-4 border border-emerald-100">
                        <h4 className="text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5 text-emerald-500 animate-spin" style={{ animationDuration: '4s' }} />
                          Instant Scan Demo Foods
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">Click any food below. We fetch the image from Unsplash and run the actual Gemini analysis instantly!</p>
                      </div>

                      <div className="space-y-2.5">
                        {DEMO_MEALS.map((demo) => (
                          <button
                            key={demo.name}
                            type="button"
                            onClick={() => handleSelectDemoMeal(demo)}
                            disabled={scanning}
                            className="w-full text-left p-2.5 bg-white border border-slate-100 rounded-2xl hover:border-emerald-300 hover:shadow-md transition flex items-center space-x-3 group"
                          >
                            <img src={demo.url} alt={demo.name} className="w-14 h-14 rounded-xl object-cover" />
                            <div className="flex-grow">
                              <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-700">{demo.name}</div>
                              <p className="text-[10px] text-slate-400 line-clamp-1 mt-0.5">{demo.description}</p>
                              <span className="inline-block mt-1 text-[9px] font-bold uppercase bg-slate-100 text-slate-500 px-2 py-0.5 rounded">
                                {demo.type}
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* UPLOADER / CAMERA (7 columns) */}
                    <div className="md:col-span-7 flex flex-col space-y-4">
                      {/* Photo selection input wrapper */}
                      <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl p-6 flex flex-col items-center justify-center text-center relative overflow-hidden group">
                        {scanImage ? (
                          <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black flex items-center justify-center">
                            <img src={`data:${scanMimeType};base64,${scanImage}`} alt="preview" className="max-h-full max-w-full object-contain" />
                            <button
                              onClick={() => setScanImage(null)}
                              className="absolute top-2 right-2 bg-black/60 text-white p-1.5 rounded-full hover:bg-black transition"
                            >
                              <X className="w-4 h-4" />
                            </button>

                            {/* SCANNING ACTIVE PULSER */}
                            {scanning && (
                              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-400 to-teal-500 animate-[bounce_2s_infinite] shadow-lg shadow-emerald-400" />
                            )}
                          </div>
                        ) : (
                          <div className="py-6 flex flex-col items-center">
                            <Upload className="w-10 h-10 text-slate-300 mb-2 group-hover:scale-110 transition duration-200" />
                            <p className="text-xs text-slate-500 font-bold">Drag and drop your food photo here, or click to browse</p>
                            <p className="text-[10px] text-slate-400 mt-1">Supports JPEG, PNG, WEBP</p>
                            <button
                              onClick={() => fileInputRef.current?.click()}
                              type="button"
                              className="mt-3 px-4 py-1.5 bg-emerald-500 text-white text-xs font-bold rounded-xl hover:bg-emerald-600 transition"
                            >
                              Browse Photos
                            </button>
                          </div>
                        )}

                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleFileChange}
                          className="hidden"
                        />
                      </div>

                      {/* Scan trigger button controls */}
                      {scanImage && (
                        <div className="flex flex-col md:flex-row gap-3">
                          <div className="flex-grow flex items-center space-x-2 bg-slate-100 px-3 py-1.5 rounded-xl">
                            <span className="text-xs font-bold text-slate-500 uppercase">Period:</span>
                            <select
                              value={scanMealType}
                              onChange={(e) => setScanMealType(e.target.value)}
                              className="bg-transparent text-sm font-semibold focus:outline-none"
                            >
                              <option>Breakfast</option>
                              <option>Lunch</option>
                              <option>Dinner</option>
                              <option>Snack</option>
                            </select>
                          </div>

                          <button
                            onClick={handleScanSubmit}
                            disabled={scanning}
                            className="px-6 py-2 bg-emerald-500 text-white rounded-xl text-sm font-bold hover:bg-emerald-600 disabled:bg-slate-300 transition flex items-center justify-center space-x-2 shadow-md shadow-emerald-500/10"
                          >
                            <Sparkles className="w-4 h-4" />
                            <span>{scanning ? 'Analyzing Plates...' : 'Run AI Nutrition Scan'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* ERROR DISPLAY */}
                  {scanError && (
                    <div className="bg-rose-50 text-rose-700 px-4 py-3 rounded-2xl flex items-start space-x-2 border border-rose-100">
                      <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-xs font-bold">Scanner Error</div>
                        <p className="text-[11px] mt-0.5">{scanError}</p>
                      </div>
                    </div>
                  )}

                  {/* LOADING STATE ANIMATION DETAILS */}
                  {scanning && (
                    <div className="bg-emerald-50/40 border border-emerald-100 rounded-3xl p-6 flex flex-col items-center text-center space-y-3">
                      <div className="animate-spin rounded-full h-8 w-8 border-4 border-emerald-500 border-t-transparent"></div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">Identifying food elements...</h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">Gemini 3.5 is calculating macros, estimating weights, and mapping macronutrient profiles.</p>
                      </div>
                    </div>
                  )}

                  {/* COMPLETED SCAN RESULTS PANEL */}
                  {scanResult && (
                    <div className="bg-slate-50 border border-slate-200/80 rounded-3xl p-6 space-y-6">
                      <div className="flex flex-col md:flex-row md:items-start justify-between border-b border-slate-200 pb-4 gap-4">
                        <div className="flex-grow space-y-3">
                          <span className="bg-amber-100 text-amber-800 text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider animate-pulse">
                            AI Scan Complete — Ready to Log
                          </span>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                            <div>
                              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Meal Period</label>
                              <select
                                value={scanResult.mealType}
                                onChange={(e) => setScanResult({ ...scanResult, mealType: e.target.value })}
                                className="w-full text-xs font-semibold border border-slate-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                              >
                                <option>Breakfast</option>
                                <option>Lunch</option>
                                <option>Dinner</option>
                                <option>Snack</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Meal Summary / Description</label>
                              <input
                                type="text"
                                value={scanResult.briefReasoning}
                                onChange={(e) => setScanResult({ ...scanResult, briefReasoning: e.target.value })}
                                className="w-full text-xs font-semibold border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                placeholder="e.g. Salmon Bowl with broccoli"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="bg-white px-4 py-3 rounded-2xl border border-slate-200 text-center shrink-0 min-w-[120px]">
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">AI Confidence</span>
                          <span className="text-2xl font-black text-emerald-600">{(scanResult.items[0] as any)?.confidence || 95}%</span>
                        </div>
                      </div>

                      {/* MACRO SUMMARY BUBBLES */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="bg-white rounded-2xl p-3 border border-slate-200/60 text-center">
                          <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Calories</span>
                          <div className="text-xl font-extrabold text-orange-500 mt-0.5">{scanResult.totalMacros.calories} kcal</div>
                        </div>
                        <div className="bg-white rounded-2xl p-3 border border-slate-200/60 text-center">
                          <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Protein</span>
                          <div className="text-xl font-extrabold text-emerald-600 mt-0.5">{scanResult.totalMacros.protein}g</div>
                        </div>
                        <div className="bg-white rounded-2xl p-3 border border-slate-200/60 text-center">
                          <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Carbs</span>
                          <div className="text-xl font-extrabold text-amber-500 mt-0.5">{scanResult.totalMacros.carbs}g</div>
                        </div>
                        <div className="bg-white rounded-2xl p-3 border border-slate-200/60 text-center">
                          <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Fat</span>
                          <div className="text-xl font-extrabold text-rose-500 mt-0.5">{scanResult.totalMacros.fat}g</div>
                        </div>
                      </div>

                      {/* DETECTED INGREDIENTS BREAKDOWN LIST */}
                      <div className="bg-white rounded-2xl p-4 border border-slate-200/60">
                        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">Ingredient Macro Breakdown</h4>
                        <div className="space-y-3">
                          {scanResult.items.map((it, idx) => (
                            <div key={idx} className="flex flex-col md:flex-row md:items-center justify-between p-3 bg-slate-50/50 rounded-xl border border-slate-100 gap-2 text-xs">
                              <div className="flex items-center space-x-2">
                                <span className="bg-emerald-500 text-white w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px]">
                                  {idx + 1}
                                </span>
                                <span className="font-bold text-slate-900">{it.name}</span>
                                <span className="text-[10px] bg-slate-100 text-slate-500 font-semibold px-2 py-0.5 rounded">
                                  {it.confidence}% confidence
                                </span>
                              </div>
                              <div className="flex space-x-3 text-slate-500 font-medium ml-7 md:ml-0">
                                <span>🔥 <strong className="text-slate-800">{it.calories}</strong> kcal</span>
                                <span>🥩 Protein: <strong className="text-slate-800">{it.protein}g</strong></span>
                                <span>🌾 Carbs: <strong className="text-slate-800">{it.carbs}g</strong></span>
                                <span>🧈 Fat: <strong className="text-slate-800">{it.fat}g</strong></span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="flex justify-end gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            setScanResult(null);
                            setScanImage(null);
                          }}
                          className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
                        >
                          Cancel / Reset
                        </button>
                        
                        <button
                          type="button"
                          onClick={handleSaveScannedMeal}
                          disabled={savingScan}
                          className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold disabled:bg-slate-300 transition flex items-center gap-1.5 shadow-md shadow-emerald-500/10"
                        >
                          {savingScan ? (
                            <>
                              <span className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent" />
                              Saving to Daily Log...
                            </>
                          ) : (
                            <>
                              <Check className="w-4 h-4" />
                              Save to Daily Meal Plan
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 3. AI NATURAL TEXT LOGGER PANEL */}
          {activeTab === 'text-analysis' && (
            <div className="rounded-3xl p-6 shadow-md border space-y-6 animate-fade-in-up transition-colors duration-300" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-primary)' }} id="text_analyzer_view">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-emerald-500" />
                  AI Natural Language Log
                </h2>
                <p className="text-xs text-slate-500">Simply type or paste details of what you ate. Gemini AI will analyze your description and detail its ingredients and calories before logging.</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Inputs card */}
                <div className="lg:col-span-5 bg-slate-50/50 border border-slate-100 p-5 rounded-2xl space-y-4">
                  <form onSubmit={handleAnalyzeText} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">What did you eat?</label>
                      <textarea
                        required
                        rows={4}
                        placeholder='e.g., "100g raw chana, 2 boiled eggs and a glass of skim milk"'
                        value={textMealDescription}
                        onChange={(e) => setTextMealDescription(e.target.value)}
                        className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-3.5 bg-white focus:ring-1 focus:ring-emerald-500 focus:outline-none placeholder-slate-400"
                      />
                      <p className="text-[10px] text-slate-400 mt-1">Specify quantities (grams, ounces, pieces) for high accuracy.</p>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Meal Period</label>
                      <select
                        value={textMealType}
                        onChange={(e) => setTextMealType(e.target.value)}
                        className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 bg-white focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                      >
                        <option>Breakfast</option>
                        <option>Lunch</option>
                        <option>Dinner</option>
                        <option>Snack</option>
                      </select>
                    </div>

                    <button
                      type="submit"
                      disabled={analyzingText || !textMealDescription.trim()}
                      className="w-full py-3 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 transition flex items-center justify-center space-x-2 shadow-lg"
                    >
                      {analyzingText ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                          <span>AI Parsing...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4 text-emerald-400" />
                          <span>Analyze with Gemini AI</span>
                        </>
                      )}
                    </button>
                  </form>
                </div>

                {/* Results Preview */}
                <div className="lg:col-span-7 space-y-4">
                  {textAnalysisError && (
                    <div className="bg-rose-50 text-rose-700 p-4 rounded-2xl flex items-start space-x-2 border border-rose-100">
                      <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-xs font-bold">Analysis Failed</div>
                        <p className="text-[11px] mt-0.5">{textAnalysisError}</p>
                      </div>
                    </div>
                  )}

                  {!textAnalysisResult && !analyzingText && !textAnalysisError && (
                    <div className="h-full min-h-[250px] border-2 border-dashed border-slate-200 rounded-3xl flex flex-col items-center justify-center text-center p-6 bg-slate-50/20">
                      <div className="bg-emerald-50 text-emerald-500 p-3 rounded-full mb-3">
                        <Sparkles className="w-6 h-6" />
                      </div>
                      <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Awaiting Meal Description</h4>
                      <p className="text-xs text-slate-400 mt-1 max-w-xs">Type your meal on the left, and click Analyze. Our AI will break down the precise macro components.</p>
                    </div>
                  )}

                  {analyzingText && (
                    <div className="h-full min-h-[250px] border border-slate-100 bg-emerald-50/10 rounded-3xl flex flex-col items-center justify-center text-center p-6 space-y-3">
                      <div className="animate-spin rounded-full h-8 w-8 border-4 border-emerald-500 border-t-transparent"></div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">Consulting Gemini Dietetic Model...</h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">Calculating protein ratios, mapping calories, and generating reasoning details.</p>
                      </div>
                    </div>
                  )}

                  {textAnalysisResult && (
                    <div className="bg-slate-50 border border-slate-200/60 rounded-3xl p-5 space-y-5">
                      <div className="flex justify-between items-start gap-4 flex-wrap">
                        <div>
                          <span className="bg-emerald-100 text-emerald-800 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                            Analysis Successful
                          </span>
                          <h3 className="text-sm font-extrabold text-slate-800 mt-2">
                            {textAnalysisResult.briefReasoning}
                          </h3>
                        </div>
                        <div className="bg-white px-3 py-1.5 rounded-xl border border-slate-200 text-center shrink-0">
                          <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block">AI Confidence</span>
                          <span className="text-lg font-black text-emerald-600">{(textAnalysisResult.items?.[0]?.confidence || 95)}%</span>
                        </div>
                      </div>

                      {/* MACRO SUMMARY BUBBLES */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="bg-white rounded-xl p-3 border border-slate-200/50 text-center">
                          <span className="text-[9px] text-slate-400 uppercase font-semibold">Calories</span>
                          <div className="text-base font-black text-orange-500 mt-0.5">{textAnalysisResult.totalMacros.calories} kcal</div>
                        </div>
                        <div className="bg-white rounded-xl p-3 border border-slate-200/50 text-center">
                          <span className="text-[9px] text-slate-400 uppercase font-semibold">Protein</span>
                          <div className="text-base font-black text-emerald-600 mt-0.5">{textAnalysisResult.totalMacros.protein}g</div>
                        </div>
                        <div className="bg-white rounded-xl p-3 border border-slate-200/50 text-center">
                          <span className="text-[9px] text-slate-400 uppercase font-semibold">Carbs</span>
                          <div className="text-base font-black text-amber-500 mt-0.5">{textAnalysisResult.totalMacros.carbs}g</div>
                        </div>
                        <div className="bg-white rounded-xl p-3 border border-slate-200/50 text-center">
                          <span className="text-[9px] text-slate-400 uppercase font-semibold">Fat</span>
                          <div className="text-base font-black text-rose-500 mt-0.5">{textAnalysisResult.totalMacros.fat}g</div>
                        </div>
                      </div>

                      {/* DETECTED INGREDIENTS */}
                      <div className="bg-white rounded-xl p-4 border border-slate-200/50">
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Detected Ingredients</h4>
                        <div className="space-y-2">
                          {textAnalysisResult.items?.map((it: any, idx: number) => (
                            <div key={idx} className="flex justify-between items-center p-2 bg-slate-50/50 rounded-lg text-xs gap-2">
                              <span className="font-bold text-slate-800">{it.name}</span>
                              <div className="flex space-x-2 text-slate-500">
                                <span>🔥 {it.calories} kcal</span>
                                <span>🥩 {it.protein}g P</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="flex justify-end gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => setTextAnalysisResult(null)}
                          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs font-semibold transition"
                        >
                          Discard
                        </button>
                        
                        <button
                          type="button"
                          onClick={handleSaveTextMeal}
                          disabled={savingScan}
                          className="px-5 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-xs font-bold disabled:bg-slate-300 transition flex items-center gap-1.5 shadow-md shadow-emerald-500/10"
                        >
                          {savingScan ? (
                            <>
                              <span className="animate-spin rounded-full h-3 w-3 border-2 border-white border-t-transparent" />
                              Saving...
                            </>
                          ) : (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              Add Meal Plan
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 4. NUTRITION TRENDS (CUSTOM SVG CHARTS) */}
          {activeTab === 'analytics' && (
            <div className="rounded-3xl p-6 shadow-md border space-y-6 animate-fade-in-up transition-colors duration-300" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-primary)' }} id="analytics_view">
              <div className="border-b border-slate-100 pb-3 flex justify-between items-center flex-wrap gap-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                    <BarChart2 className="w-5 h-5 text-emerald-500" />
                    Macro & Hydration Analytics
                  </h2>
                  <p className="text-xs text-slate-500">Your historical logging profile covering the past 7 days against target metrics.</p>
                </div>
              </div>

              {analyticsData.length === 0 ? (
                <div className="py-20 text-center text-slate-400 text-sm">
                  Insufficient data to draw trends. Please log meals or water first.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* CHART 1: CALORIES CHART */}
                  <div className="border border-slate-100 rounded-3xl p-4 space-y-4">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">7-Day Calorie Tracker (kcal)</h3>
                    
                    {/* SVG BAR CHART */}
                    <div className="w-full h-60">
                      <svg className="w-full h-full" viewBox="0 0 400 240">
                        {/* Target Grid Line */}
                        <line x1="40" y1="50" x2="380" y2="50" stroke="#f43f5e" strokeWidth="1.5" strokeDasharray="3 3" />
                        <text x="380" y="44" fill="#f43f5e" fontSize="8" fontWeight="bold" textAnchor="end">GOAL ({goals.calories} kcal)</text>

                        {/* X/Y Axis Lines */}
                        <line x1="40" y1="200" x2="380" y2="200" stroke="#cbd5e1" strokeWidth="1" />
                        <line x1="40" y1="200" x2="40" y2="20" stroke="#cbd5e1" strokeWidth="1" />

                        {/* Vertical Grid labels */}
                        <text x="35" y="53" fill="#94a3b8" fontSize="8" textAnchor="end">2000</text>
                        <text x="35" y="125" fill="#94a3b8" fontSize="8" textAnchor="end">1000</text>
                        <text x="35" y="195" fill="#94a3b8" fontSize="8" textAnchor="end">0</text>

                        {/* Bars rendering */}
                        {analyticsData.map((day, idx) => {
                          const x = 50 + idx * 46;
                          const barHeight = Math.min((day.calories / 2500) * 180, 180); // max 180px
                          const y = 200 - barHeight;

                          return (
                            <g key={day.date} className="group cursor-pointer">
                              {/* Hover outline */}
                              <rect
                                x={x}
                                y={20}
                                width="30"
                                height="180"
                                fill="transparent"
                                className="hover:fill-slate-50/50"
                              />
                              {/* Actual calorie bar */}
                              <rect
                                x={x + 4}
                                y={y}
                                width="22"
                                height={Math.max(barHeight, 2)}
                                fill={day.calories >= goals.calories ? '#10b981' : '#10b981aa'}
                                rx="4"
                              />
                              {/* Hover data tooltip */}
                              <text
                                x={x + 15}
                                y={y - 6}
                                fill="#0f172a"
                                fontSize="9"
                                fontWeight="bold"
                                textAnchor="middle"
                                className="opacity-0 group-hover:opacity-100 transition duration-150"
                              >
                                {day.calories}
                              </text>
                              {/* X Label */}
                              <text
                                x={x + 15}
                                y="215"
                                fill="#64748b"
                                fontSize="8"
                                fontWeight="bold"
                                textAnchor="middle"
                              >
                                {day.label.split(',')[0]}
                              </text>
                            </g>
                          );
                        })}
                      </svg>
                    </div>
                  </div>

                  {/* CHART 2: HYDRATION CHART */}
                  <div className="border border-slate-100 rounded-3xl p-4 space-y-4">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">7-Day Hydration Tracker (ml)</h3>
                    
                    {/* SVG AREA CHART */}
                    <div className="w-full h-60">
                      <svg className="w-full h-full" viewBox="0 0 400 240">
                        {/* Target Grid Line */}
                        <line x1="40" y1="70" x2="380" y2="70" stroke="#3b82f6" strokeWidth="1.5" strokeDasharray="3 3" />
                        <text x="380" y="64" fill="#3b82f6" fontSize="8" fontWeight="bold" textAnchor="end">GOAL ({goals.water} ml)</text>

                        {/* X/Y Axis Lines */}
                        <line x1="40" y1="200" x2="380" y2="200" stroke="#cbd5e1" strokeWidth="1" />
                        <line x1="40" y1="200" x2="40" y2="20" stroke="#cbd5e1" strokeWidth="1" />

                        {/* Labels */}
                        <text x="35" y="73" fill="#94a3b8" fontSize="8" textAnchor="end">2500</text>
                        <text x="35" y="135" fill="#94a3b8" fontSize="8" textAnchor="end">1250</text>
                        <text x="35" y="195" fill="#94a3b8" fontSize="8" textAnchor="end">0</text>

                        {/* Area Points */}
                        {(() => {
                          const points = analyticsData.map((day, idx) => {
                            const x = 65 + idx * 48;
                            const height = Math.min((day.water / 3000) * 160, 160);
                            const y = 200 - height;
                            return { x, y, value: day.water, label: day.label.split(',')[0] };
                          });

                          const pathD = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
                          const fillD = `${pathD} L ${points[points.length - 1].x} 200 L ${points[0].x} 200 Z`;

                          return (
                            <g>
                              {/* Filled background area */}
                              <path d={fillD} fill="#3b82f615" />
                              {/* Glowing line path */}
                              <path d={pathD} fill="none" stroke="#3b82f6" strokeWidth="3" strokeLinecap="round" />

                              {/* Interactive dots overlay */}
                              {points.map((p) => (
                                <g key={p.x} className="group cursor-pointer">
                                  <circle cx={p.x} cy={p.y} r="5" fill="#3b82f6" stroke="#ffffff" strokeWidth="1.5" />
                                  <circle cx={p.x} cy={p.y} r="10" fill="#3b82f6" opacity="0" className="group-hover:opacity-20 transition" />
                                  <text
                                    x={p.x}
                                    y={p.y - 10}
                                    fill="#0f172a"
                                    fontSize="8"
                                    fontWeight="extrabold"
                                    textAnchor="middle"
                                    className="opacity-0 group-hover:opacity-100 transition duration-150"
                                  >
                                    {p.value}ml
                                  </text>
                                  <text
                                    x={p.x}
                                    y="215"
                                    fill="#64748b"
                                    fontSize="8"
                                    fontWeight="bold"
                                    textAnchor="middle"
                                  >
                                    {p.label}
                                  </text>
                                </g>
                              ))}
                            </g>
                          );
                        })()}
                      </svg>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 4. HISTORY LOG LIST VIEW */}
          {activeTab === 'history' && (
            <div className="rounded-3xl p-6 shadow-md border space-y-6 animate-fade-in-up transition-colors duration-300" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-primary)' }} id="history_view">
              <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                    <History className="w-5 h-5 text-emerald-500" />
                    Meal Log History
                  </h2>
                  <p className="text-xs text-slate-500">A historical, deep chronicle of all your meals, ingredients, and confidence ratings.</p>
                </div>
              </div>

              {meals.length === 0 ? (
                <div className="py-20 text-center text-slate-400 text-sm">
                  No meals logged yet. Once you scan or manually log, they will appear in this history vault.
                </div>
              ) : (
                <div className="space-y-4">
                  {meals.map((meal) => (
                    <div key={meal.id} className="border border-slate-150 rounded-2xl p-4 hover:shadow-md transition bg-slate-50/20">
                      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
                        <div className="flex items-center space-x-4">
                          {meal.photoUrl ? (
                            <img src={meal.photoUrl} alt="meal" className="w-20 h-20 rounded-2xl object-cover shrink-0 border border-slate-100" />
                          ) : (
                            <div className="w-20 h-20 rounded-2xl bg-emerald-50 text-emerald-600 flex flex-col items-center justify-center font-bold text-lg border border-slate-100 shrink-0">
                              <Apple className="w-8 h-8" />
                              <span className="text-[10px] uppercase font-black tracking-widest mt-1">{meal.mealType[0]}</span>
                            </div>
                          )}
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className="text-xs font-bold uppercase tracking-wider bg-slate-200/60 text-slate-700 px-2.5 py-0.5 rounded-full">
                                {meal.mealType}
                              </span>
                              <span className="text-[10px] text-slate-400 font-semibold flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5" />
                                {new Date(meal.loggedAt).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })} at {new Date(meal.loggedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                            <h3 className="text-base font-bold text-slate-900 mt-2">{meal.briefReasoning}</h3>
                            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 mt-1 font-medium">
                              <span>🔥 <strong className="text-slate-800">{meal.totalMacros.calories} kcal</strong></span>
                              <span>🥩 Protein: <strong className="text-slate-800">{meal.totalMacros.protein}g</strong></span>
                              <span>🌾 Carbs: <strong className="text-slate-800">{meal.totalMacros.carbs}g</strong></span>
                              <span>🧈 Fat: <strong className="text-slate-800">{meal.totalMacros.fat}g</strong></span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center space-x-3 shrink-0 ml-auto md:ml-0">
                          {meal.items && meal.items.length > 0 && (
                            <span className="text-[10px] text-emerald-600 bg-emerald-50 font-bold px-2 py-1 rounded-md">
                              AI Confidence: {meal.items[0].confidence}%
                            </span>
                          )}
                          {confirmDeleteMealId === meal.id ? (
                            <div className="flex items-center space-x-1 animate-fade-in bg-rose-50 border border-rose-100 p-1 rounded-xl">
                              <button
                                onClick={() => handleDeleteMeal(meal.id)}
                                className="px-3 py-1 bg-rose-500 text-white text-[10px] font-bold rounded-lg hover:bg-rose-600 transition shadow-sm"
                              >
                                Confirm
                              </button>
                              <button
                                onClick={() => setConfirmDeleteMealId(null)}
                                className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
                                title="Cancel"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => {
                                setConfirmDeleteMealId(meal.id);
                                setConfirmDeleteWaterId(null);
                              }}
                              className="p-2 text-slate-400 hover:text-rose-500 rounded-xl hover:bg-slate-100 transition"
                              title="Delete Entry"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Display individual items expander if present */}
                      {meal.items && meal.items.length > 1 && (
                        <div className="mt-3.5 pt-3.5 border-t border-slate-200/50">
                          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block mb-2">Identified Ingredients</span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {meal.items.map((it, idx) => (
                              <div key={idx} className="bg-white px-3 py-2 rounded-xl text-[11px] border border-slate-100 flex justify-between items-center">
                                <span className="font-bold text-slate-800">{it.name}</span>
                                <span className="text-slate-500 font-medium">({it.calories} kcal | {it.protein}g P)</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 4.5. 7-DAY MEAL PLANNER PANEL */}
          {activeTab === 'meal-plan' && (
            <div className="space-y-6 animate-fade-in text-left">
              {!userPremium ? (
                /* Premium Paywall */
                <div className="bg-slate-900 text-white rounded-3xl p-8 relative overflow-hidden shadow-2xl border border-slate-800 flex flex-col md:flex-row items-center gap-8">
                  <div className="absolute right-0 bottom-0 opacity-5 transform translate-x-12 translate-y-12 scale-150">
                    <Crown className="w-96 h-96" />
                  </div>
                  
                  <div className="flex-grow space-y-5 relative z-10 max-w-2xl">
                    <span className="bg-amber-400 text-slate-950 text-[10px] px-3 py-1.5 rounded-full font-black uppercase tracking-widest inline-flex items-center gap-1 shadow-md shadow-amber-400/20">
                      <Crown className="w-3 h-3 fill-slate-950" />
                      Premium Access Required
                    </span>
                    <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight">
                      Construct Your Elite 7-Day AI Nutrition Plan
                    </h2>
                    <p className="text-slate-300 text-sm leading-relaxed">
                      Transform your physique with sports-dietitian accuracy. Our advanced AI model analyzes your specific height ({height} cm), current weight ({currentWeight} kg), target weight ({targetWeight} kg), age, gender, activity tier, and core objective to compose a completely personalized, tasty 7-day meal outline.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                      <div className="flex items-start space-x-2.5">
                        <div className="bg-amber-400/10 text-amber-300 p-1 rounded-lg shrink-0 mt-0.5">
                          <Check className="w-4 h-4" />
                        </div>
                        <span className="text-xs text-slate-200 font-medium">Daily exact macro targets (Protein/Carb/Fat)</span>
                      </div>
                      <div className="flex items-start space-x-2.5">
                        <div className="bg-amber-400/10 text-amber-300 p-1 rounded-lg shrink-0 mt-0.5">
                          <Check className="w-4 h-4" />
                        </div>
                        <span className="text-xs text-slate-200 font-medium">4 healthy curated daily meals with preparation tips</span>
                      </div>
                      <div className="flex items-start space-x-2.5">
                        <div className="bg-amber-400/10 text-amber-300 p-1 rounded-lg shrink-0 mt-0.5">
                          <Check className="w-4 h-4" />
                        </div>
                        <span className="text-xs text-slate-200 font-medium">Auto-adjusts for weight loss, maintenance or bulk</span>
                      </div>
                      <div className="flex items-start space-x-2.5">
                        <div className="bg-amber-400/10 text-amber-300 p-1 rounded-lg shrink-0 mt-0.5">
                          <Check className="w-4 h-4" />
                        </div>
                        <span className="text-xs text-slate-200 font-medium">Gemini Pro Elite sports nutrition coaching</span>
                      </div>
                    </div>

                    <div className="pt-6 flex flex-col sm:flex-row items-center gap-4">
                      <button
                        onClick={handleTriggerRazorpaySandbox}
                        className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-slate-950 hover:text-white rounded-2xl font-black text-sm tracking-tight transition duration-150 flex items-center justify-center gap-2 shadow-lg shadow-amber-400/10 hover:shadow-amber-500/30 cursor-pointer"
                      >
                        <span>Activate Pro Membership (₹499)</span>
                        <Zap className="w-4 h-4 fill-current shrink-0 animate-bounce" />
                      </button>
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1 bg-slate-800/60 px-3 py-1.5 rounded-xl border border-slate-800">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                        Razorpay Sandbox Sandbox Mode
                      </span>
                    </div>
                  </div>

                  <div className="w-full md:w-80 bg-slate-800/40 border border-slate-800/80 rounded-2xl p-6 space-y-4 shrink-0 text-left">
                    <h3 className="font-extrabold text-sm text-slate-100 flex items-center gap-1.5 border-b border-slate-800 pb-2">
                      <Scale className="w-4 h-4 text-amber-400" />
                      Synchronized Profile
                    </h3>
                    <div className="space-y-3.5 text-xs text-slate-300">
                      <div className="flex justify-between">
                        <span className="text-slate-400 font-semibold">Height</span>
                        <span className="font-bold text-white">{height} cm</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400 font-semibold">Current Weight</span>
                        <span className="font-bold text-white">{currentWeight} kg</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400 font-semibold">Target Weight</span>
                        <span className="font-bold text-white">{targetWeight} kg</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400 font-semibold">BMI Level</span>
                        <span className="font-bold text-white">{(currentWeight / ((height / 100) * (height / 100))).toFixed(1)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400 font-semibold">Objective</span>
                        <span className="font-bold text-emerald-400 capitalize">{objective.replace('_', ' ')}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* Premium Meal Plan Content */
                <div className="space-y-6">
                  {/* Premium badge banner */}
                  <div className="bg-emerald-50/60 border border-emerald-100 rounded-3xl p-6 flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="flex items-center space-x-3.5">
                      <div className="bg-gradient-to-tr from-amber-400 to-orange-400 p-3 rounded-2xl text-slate-950 shadow-md shadow-amber-400/15">
                        <Crown className="w-6 h-6 fill-slate-950" />
                      </div>
                      <div>
                        <h2 className="text-xl font-black text-slate-900 tracking-tight">Active Pro Membership</h2>
                        <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                          <span>Verified Sandbox Payment: {razorpayPaymentId}</span>
                          <span className="bg-emerald-100 text-emerald-800 text-[8px] px-1.5 py-0.5 rounded-full uppercase font-black tracking-widest">Validated</span>
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={handleGenerateMealPlan}
                      disabled={generatingMealPlan}
                      className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black shrink-0 transition flex items-center gap-1.5 shadow-md cursor-pointer disabled:opacity-55"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      <span>{mealPlan ? 'Regenerate AI Plan' : 'Generate AI Plan'}</span>
                    </button>
                  </div>

                  {generatingMealPlan ? (
                    /* Loading Spinner Screen */
                    <div className="bg-white rounded-3xl border border-slate-100 p-16 flex flex-col items-center justify-center text-center space-y-6 animate-pulse">
                      <div className="relative">
                        <div className="w-16 h-16 border-4 border-slate-100 border-t-emerald-500 rounded-full animate-spin" />
                        <span className="absolute inset-0 flex items-center justify-center text-xl">🥗</span>
                      </div>
                      <div className="space-y-2 max-w-md">
                        <h3 className="text-lg font-black text-slate-900">Formulating Sports Diet...</h3>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          Gemini is calculating accurate calorie deficit/surplus, optimizing amino-acid profiles for muscle recomp, and compiling 7 distinct days...
                        </p>
                      </div>
                      {/* Random diet tip block */}
                      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 max-w-sm text-xs text-slate-600 italic">
                        "Pro Tip: Ensure you maintain daily step goals alongside the nutrition plan to optimize calorie expenditure and metabolic health."
                      </div>
                    </div>
                  ) : !mealPlan ? (
                    /* Onboarding screen */
                    <div className="bg-white rounded-3xl border border-slate-100 p-16 text-center space-y-6">
                      <div className="bg-slate-50 p-4 rounded-full inline-block">
                        <Calendar className="w-12 h-12 text-slate-400 opacity-60" />
                      </div>
                      <div className="space-y-2 max-w-lg mx-auto">
                        <h3 className="text-xl font-extrabold text-slate-900">Your AI Eating Plan Is Ready to Construct</h3>
                        <p className="text-slate-500 text-sm">
                          Using your height ({height}cm), weight ({currentWeight}kg), objective ({objective.replace('_', ' ')}), and moderate activity, Gemini will assemble a professional 7-day layout.
                        </p>
                      </div>
                      <button
                        onClick={handleGenerateMealPlan}
                        className="px-8 py-3.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl font-black text-xs transition shadow-lg shadow-emerald-500/10 cursor-pointer"
                      >
                        🚀 Construct 7-Day Plan Now
                      </button>
                    </div>
                  ) : (
                    /* Interactive AI Meal Plan Display */
                    <div className="space-y-6">
                      {/* Meal plan summary card */}
                      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-3">
                        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                          <span>🗒️</span> Nutritionist Overview & Hydration advice
                        </h3>
                        <p className="text-xs text-slate-600 leading-relaxed bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                          {mealPlan.summary}
                        </p>
                      </div>

                      {/* Day Grid Cards */}
                      <div className="space-y-4">
                        <div className="flex justify-between items-center">
                          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">7-Day Eating Schedule</h3>
                          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Expanded Calendar</span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
                          {mealPlan.days?.map((day: any) => (
                            <div key={day.dayNumber} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex flex-col justify-between space-y-4 md:col-span-7">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-50 pb-3 gap-2">
                                <div className="flex items-center space-x-3">
                                  <span className="bg-emerald-100 text-emerald-800 text-xs font-black w-7 h-7 rounded-full flex items-center justify-center">
                                    {day.dayNumber}
                                  </span>
                                  <div>
                                    <h4 className="font-extrabold text-slate-900 text-sm">{day.dayName}</h4>
                                    <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Day targets</p>
                                  </div>
                                </div>

                                <div className="flex flex-wrap gap-2 text-[10px] font-bold">
                                  <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg">🔥 {day.calories} kcal</span>
                                  <span className="bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-lg">P: {day.protein}g</span>
                                  <span className="bg-amber-50 text-amber-700 px-2.5 py-1 rounded-lg">C: {day.carbs}g</span>
                                  <span className="bg-rose-50 text-rose-700 px-2.5 py-1 rounded-lg">F: {day.fat}g</span>
                                </div>
                              </div>

                              {/* Day meals horizontal list */}
                              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-1">
                                {day.meals && Object.entries(day.meals).map(([mealKey, mealItem]: [string, any]) => (
                                  <div key={mealKey} className="bg-slate-50/50 hover:bg-slate-50 p-3.5 rounded-2xl border border-slate-100 text-left flex flex-col justify-between space-y-3.5 transition">
                                    <div>
                                      <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400 capitalize block mb-1">
                                        {mealKey}
                                      </span>
                                      <h5 className="font-bold text-slate-800 text-xs leading-snug line-clamp-2" title={mealItem.name}>
                                        {mealItem.name}
                                      </h5>
                                    </div>

                                    <div className="space-y-2">
                                      {/* macros */}
                                      <div className="flex flex-wrap gap-1.5 text-[9px] font-semibold text-slate-500">
                                        <span className="bg-slate-100 px-1.5 py-0.5 rounded">{mealItem.calories} kcal</span>
                                        <span className="bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded">P: {mealItem.protein}g</span>
                                      </div>
                                      
                                      {/* prep tip */}
                                      {mealItem.prepTip && (
                                        <p className="text-[10px] text-slate-400 leading-normal border-t border-slate-100/60 pt-2 italic">
                                          💡 {mealItem.prepTip}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 5. SETTINGS & GOALS SETTING PANEL */}
          {activeTab === 'settings' && (
            <div className="rounded-3xl p-6 shadow-md border space-y-6 animate-fade-in-up transition-colors duration-300" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-primary)' }} id="settings_view">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <Settings className="w-5 h-5 text-emerald-500" />
                  Personal Nutrition targets & Export
                </h2>
                <p className="text-xs text-slate-500">Edit your daily requirements and download offline backups of your logs.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                
                {/* SETTINGS FORM (8 columns) */}
                <form onSubmit={handleSaveSettings} className="space-y-4 md:col-span-8">
                  <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-2">Configure Daily Goals</h3>
                  
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Your Name</label>
                    <input
                      type="text"
                      required
                      value={settingsName}
                      onChange={(e) => setSettingsName(e.target.value)}
                      className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Calories Goal (kcal)</label>
                      <input
                        type="number"
                        required
                        value={settingsGoalCal}
                        onChange={(e) => setSettingsGoalCal(parseInt(e.target.value) || 0)}
                        className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Water Goal (ml)</label>
                      <input
                        type="number"
                        required
                        value={settingsGoalWater}
                        onChange={(e) => setSettingsGoalWater(parseInt(e.target.value) || 0)}
                        className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Protein Goal (g)</label>
                      <input
                        type="number"
                        required
                        value={settingsGoalProt}
                        onChange={(e) => setSettingsGoalProt(parseInt(e.target.value) || 0)}
                        className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Carbohydrates Goal (g)</label>
                      <input
                        type="number"
                        required
                        value={settingsGoalCarb}
                        onChange={(e) => setSettingsGoalCarb(parseInt(e.target.value) || 0)}
                        className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Fat Goal (g)</label>
                      <input
                        type="number"
                        required
                        value={settingsGoalFat}
                        onChange={(e) => setSettingsGoalFat(parseInt(e.target.value) || 0)}
                        className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="w-full py-2.5 bg-emerald-500 text-white font-bold text-sm rounded-xl hover:bg-emerald-600 disabled:bg-slate-300 transition"
                  >
                    {savingSettings ? 'Saving Settings...' : 'Save target thresholds'}
                  </button>
                </form>

                {/* EXPORT DATA & DB DETAILS (4 columns) */}
                <div className="md:col-span-4 bg-slate-50 border border-slate-200 rounded-3xl p-5 space-y-4">
                  {/* Membership & Payment History */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3.5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">Your Plan</h4>
                      {userPremium ? (
                        <span className="bg-emerald-100 text-emerald-800 text-[9px] px-2.5 py-0.5 rounded-full font-black uppercase tracking-wider flex items-center gap-1">
                          <Crown className="w-3 h-3 fill-emerald-800" />
                          Pro Account
                        </span>
                      ) : (
                        <span className="bg-slate-100 text-slate-600 text-[9px] px-2.5 py-0.5 rounded-full font-black uppercase tracking-wider">
                          Basic Account
                        </span>
                      )}
                    </div>
                    
                    <p className="text-[10px] text-slate-500 leading-normal">
                      {userPremium 
                        ? 'Awesome! You have unlimited vision logs, personalized sports meal planners, and priority support active.' 
                        : 'Upgrade to HealthTracker Pro for ₹499 one-time to unlock intelligent multimodal vision scans and professional dietitians.'
                      }
                    </p>

                    {!userPremium && (
                      <button
                        type="button"
                        onClick={() => setShowPremiumModal(true)}
                        className="w-full py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-extrabold shadow-sm transition flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Crown className="w-3.5 h-3.5 fill-white" />
                        <span>Upgrade to Pro Now</span>
                      </button>
                    )}

                    <div className="h-px bg-slate-100 my-2" />

                    <div>
                      <h5 className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2">Simulated Razorpay Logs</h5>
                      {userPremium && razorpayPaymentId ? (
                        <div className="space-y-2">
                          <div className="bg-slate-50 border border-slate-150 p-2.5 rounded-xl text-[10px] space-y-1">
                            <div className="flex justify-between font-bold text-slate-800">
                              <span>HealthTracker Pro Upgrade</span>
                              <span className="text-emerald-600">₹499.00</span>
                            </div>
                            <div className="text-[9px] text-slate-500 font-mono space-y-0.5">
                              <p className="truncate">ID: {razorpayPaymentId}</p>
                              <p>Date: {new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}</p>
                              <p>Status: <span className="text-emerald-600 font-bold uppercase tracking-wider text-[8px] bg-emerald-50 px-1 py-0.2 rounded">SUCCESS</span></p>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <p className="text-[10px] text-slate-400 italic">No previous payments found. Upgrade to generate verification receipts.</p>
                      )}
                    </div>
                  </div>

                  <div className="h-px bg-slate-200" />
                  <div>
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">Database Engine</h3>
                    <p className="text-[10px] text-slate-500 mt-1">If you want persistent cloud-level databases, simply configure the <strong>MONGODB_URI</strong> in your Secrets panel.</p>
                  </div>

                  <div className="h-px bg-slate-200" />

                  <div>
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">Data Portability</h3>
                    <p className="text-[10px] text-slate-500 mt-1">Download a completely compiled CSV copy of all logged meals, calories, macros, and hydration intakes.</p>
                    <a
                      href="/api/export"
                      download="healthtracker_data.csv"
                      className="mt-3.5 inline-flex items-center justify-center space-x-1.5 w-full py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export Logs (CSV)</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      </main>

      {/* RAZORPAY SANDBOX CHECKOUT MODAL */}
      <RazorpaySandboxModal
        isOpen={showPremiumModal}
        onClose={() => setShowPremiumModal(false)}
        userEmail={clerkUser?.primaryEmailAddress?.emailAddress}
        onSuccess={handleCompletePremiumPayment}
      />
    </div>
  );
}

// ==========================================
// INTERACTIVE RAZORPAY SANDBOX MODAL COMPONENT
// ==========================================

const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if ((window as any).Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

interface RazorpaySandboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail?: string;
  onSuccess: (paymentId: string) => Promise<boolean>;
}

export function RazorpaySandboxModal({ isOpen, onClose, userEmail, onSuccess }: RazorpaySandboxModalProps) {
  if (!isOpen) return null;

  const [method, setMethod] = useState<'card' | 'upi' | 'netbanking' | 'wallet'>('card');
  const [status, setStatus] = useState<'idle' | 'processing' | 'otp' | 'upi_pending' | 'bank_redirect' | 'success' | 'failed'>('idle');
  const [logs, setLogs] = useState<string[]>([]);
  const [loadingRealRzp, setLoadingRealRzp] = useState(false);
  
  // Inputs state
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardName, setCardName] = useState('');
  
  const [upiId, setUpiId] = useState('');
  const [selectedBank, setSelectedBank] = useState('');
  const [selectedWallet, setSelectedWallet] = useState('');
  const [otp, setOtp] = useState('');
  
  const [countdown, setCountdown] = useState(300); // 5 min countdown
  const [errorMsg, setErrorMsg] = useState('');

  // Generate a mock payment reference ID
  const [generatedPaymentId] = useState(() => 'pay_sandbox_' + Math.random().toString(36).substring(2, 12).toUpperCase());

  // Count down timer for UPI App simulator
  useEffect(() => {
    let timer: any;
    if (status === 'upi_pending' && countdown > 0) {
      timer = setInterval(() => {
        setCountdown(prev => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [status, countdown]);

  const addLog = (msg: string) => {
    setLogs(prev => [...prev, msg]);
  };

  const handleLaunchRealRazorpay = async () => {
    setErrorMsg('');
    setLoadingRealRzp(true);
    setStatus('processing');
    setLogs(['Loading official Razorpay secure script...']);
    
    const loaded = await loadRazorpayScript();
    if (!loaded) {
      setErrorMsg('Failed to load Razorpay payment script. Please check your internet connection.');
      setStatus('idle');
      setLoadingRealRzp(false);
      return;
    }

    addLog('Razorpay secure environment verified.');
    addLog('Opening secure Razorpay Checkout overlay (Test Mode)...');

    const options = {
      key: "rzp_test_TAsdPs1q63K2eS", // Provided test mode API key
      amount: 49900, // INR 499 in paise
      currency: "INR",
      name: "HealthTracker Pro",
      description: "Upgrade to Premium Plan (Advanced AI Features)",
      image: "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=120&auto=format&fit=crop&q=80",
      handler: async function (response: any) {
        if (response.razorpay_payment_id) {
          setStatus('processing');
          setLogs([]);
          addLog(`Razorpay payment successful. ID: ${response.razorpay_payment_id}`);
          addLog('Reconciling payment parameters on the server...');
          
          const success = await onSuccess(response.razorpay_payment_id);
          if (success) {
            setStatus('success');
          } else {
            setErrorMsg('Payment verification failed on server.');
            setStatus('failed');
          }
        } else {
          setErrorMsg('No payment ID returned from gateway.');
          setStatus('failed');
        }
        setLoadingRealRzp(false);
      },
      prefill: {
        name: "Guest User",
        email: userEmail || "dkuarya@gmail.com",
        contact: "9999999999"
      },
      notes: {
        upgrade_target: "Premium Pro Plan",
        sandbox_test: "true"
      },
      theme: {
        color: "#10B981" // Mint Green
      },
      modal: {
        ondismiss: function() {
          addLog('Razorpay checkout modal dismissed by user.');
          setStatus('idle');
          setLoadingRealRzp(false);
        }
      }
    };

    try {
      const rzpObj = new (window as any).Razorpay(options);
      rzpObj.open();
    } catch (err: any) {
      console.error(err);
      setErrorMsg(`Failed to initiate Razorpay checkout: ${err.message}`);
      setStatus('idle');
      setLoadingRealRzp(false);
    }
  };

  const handleStartPayment = () => {
    setErrorMsg('');
    if (method === 'card') {
      if (!cardNumber || !cardExpiry || !cardCvv) {
        setErrorMsg('Please fill in all card details.');
        return;
      }
      setStatus('processing');
      setLogs(['Initializing card payment transaction...']);
      setTimeout(() => {
        addLog('Connecting with card association network (Visa/MC)...');
        setTimeout(() => {
          addLog('Requesting 3D-Secure 2.0 gateway node...');
          setTimeout(() => {
            setStatus('otp');
          }, 800);
        }, 800);
      }, 800);
    } else if (method === 'upi') {
      if (!upiId) {
        setErrorMsg('Please enter a valid UPI ID / Virtual Payment Address.');
        return;
      }
      setStatus('processing');
      setLogs(['Initializing UPI payment handshake...']);
      setTimeout(() => {
        addLog('Pinging UPI address registry (NPCI)...');
        setTimeout(() => {
          addLog('UPI Address validated successfully.');
          addLog('Broadcasting transaction intent request...');
          setTimeout(() => {
            setCountdown(300);
            setStatus('upi_pending');
          }, 800);
        }, 800);
      }, 800);
    } else if (method === 'netbanking') {
      if (!selectedBank) {
        setErrorMsg('Please select your preferred bank provider.');
        return;
      }
      setStatus('processing');
      setLogs(['Preparing secure Netbanking tunnel...']);
      setTimeout(() => {
        addLog(`Redirecting to secure authorization portal for ${selectedBank}...`);
        setTimeout(() => {
          setStatus('bank_redirect');
        }, 1000);
      }, 800);
    } else if (method === 'wallet') {
      if (!selectedWallet) {
        setErrorMsg('Please choose a mobile wallet option.');
        return;
      }
      setStatus('processing');
      setLogs([`Connecting with ${selectedWallet} wallet service...`]);
      setTimeout(() => {
        addLog('Deducting mock sandbox balance...');
        setTimeout(() => {
          handleTriggerSuccess();
        }, 1200);
      }, 800);
    }
  };

  const handleTriggerSuccess = async () => {
    setStatus('processing');
    setLogs(['Authorization code verified successfully.', 'Transmitting cryptographic receipt ledger...']);
    
    setTimeout(async () => {
      addLog('Reconciling sandbox receipt with HealthTracker API...');
      const ok = await onSuccess(generatedPaymentId);
      if (ok) {
        setStatus('success');
      } else {
        setErrorMsg('Sandbox verification failed at the server level.');
        setStatus('failed');
      }
    }, 1200);
  };

  const handleVerifyOtp = () => {
    if (!otp) {
      setErrorMsg('Please enter the OTP code.');
      return;
    }
    // Any OTP code works in Sandbox mode, but let's encourage 123456
    handleTriggerSuccess();
  };

  const fillTestCard = () => {
    setCardNumber('4111 1111 1111 1111');
    setCardExpiry('12/30');
    setCardCvv('123');
    setCardName('Jane Doe (Sandbox)');
    setErrorMsg('');
  };

  const fillTestUpi = () => {
    setUpiId('success@razorpay');
    setErrorMsg('');
  };

  const selectAndPayWithUpi = (app: string) => {
    const vpa = app.toLowerCase().replace(/\s+/g, '') + '@okaxis';
    setUpiId(vpa);
    setErrorMsg('');
    setStatus('processing');
    setLogs(['Initializing UPI payment handshake...']);
    setTimeout(() => {
      addLog(`Pinging ${app} address registry (NPCI)...`);
      setTimeout(() => {
        addLog('UPI Address validated successfully.');
        addLog('Broadcasting transaction intent request...');
        setTimeout(() => {
          setCountdown(300);
          setStatus('upi_pending');
        }, 800);
      }, 800);
    }, 800);
  };

  const selectAndPayWithBank = (bankId: string) => {
    setSelectedBank(bankId);
    setErrorMsg('');
    setStatus('processing');
    setLogs(['Preparing secure Netbanking tunnel...']);
    setTimeout(() => {
      addLog(`Redirecting to secure authorization portal for ${bankId}...`);
      setTimeout(() => {
        setStatus('bank_redirect');
      }, 1000);
    }, 800);
  };

  const selectAndPayWithWallet = (walletId: string) => {
    setSelectedWallet(walletId);
    setErrorMsg('');
    setStatus('processing');
    setLogs([`Connecting with ${walletId} wallet service...`]);
    setTimeout(() => {
      addLog('Deducting mock sandbox balance...');
      setTimeout(() => {
        handleTriggerSuccess();
      }, 1200);
    }, 800);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'var(--modal-overlay)', backdropFilter: 'blur(8px)' }} id="razorpay_modal_wrapper">
      <div className="w-full max-w-2xl shadow-2xl overflow-y-auto md:overflow-hidden flex flex-col md:flex-row h-auto md:h-[640px] max-h-[95vh] text-left payment-modal-enter font-sans rounded-3xl" style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-primary)' }} id="razorpay_modal_content">
        
        {/* LEFT PANEL: Premium Dark Gradient Branding */}
        <div className="p-5 md:p-6 md:w-[250px] flex flex-col shrink-0 justify-between gap-4" style={{ background: 'linear-gradient(160deg, #0f172a, #1e293b, #064e3b)', borderRight: '1px solid rgba(255,255,255,0.06)' }} id="razorpay_left_sidebar">
          <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center space-x-2">
              <div className="bg-gradient-to-br from-emerald-400 to-emerald-600 text-white p-1.5 rounded-lg shadow-md shadow-emerald-500/20">
                <Activity className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-black tracking-tight block text-white">HealthTracker<span className="text-emerald-400">AI</span></span>
                <span className="text-[9px] text-emerald-400 font-extrabold block">PRO UPGRADE</span>
              </div>
            </div>

            {/* Price Detail */}
            <div className="space-y-0.5">
              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block">Total Amount</span>
              <div className="text-2xl font-black text-white flex items-baseline">
                <span>₹499</span>
                <span className="text-xs text-slate-400 font-bold ml-1">INR</span>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="grid grid-cols-2 md:grid-cols-1 gap-1.5 md:space-y-1 pt-1 md:pt-3">
              <button
                type="button"
                onClick={() => { if (status === 'idle') setMethod('card'); }}
                disabled={status !== 'idle'}
                className={`w-full flex items-center space-x-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer text-left ${
                  method === 'card'
                    ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-white'
                } disabled:opacity-45`}
              >
                <CreditCard className="w-4 h-4 shrink-0" />
                <span>Cards Payment</span>
              </button>

              <button
                type="button"
                onClick={() => { if (status === 'idle') setMethod('upi'); }}
                disabled={status !== 'idle'}
                className={`w-full flex items-center space-x-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer text-left ${
                  method === 'upi'
                    ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-white'
                } disabled:opacity-45`}
              >
                <Smartphone className="w-4 h-4 shrink-0" />
                <span>UPI / Net QR</span>
              </button>

              <button
                type="button"
                onClick={() => { if (status === 'idle') setMethod('netbanking'); }}
                disabled={status !== 'idle'}
                className={`w-full flex items-center space-x-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer text-left ${
                  method === 'netbanking'
                    ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-white'
                } disabled:opacity-45`}
              >
                <Database className="w-4 h-4 shrink-0" />
                <span>Netbanking</span>
              </button>

              <button
                type="button"
                onClick={() => { if (status === 'idle') setMethod('wallet'); }}
                disabled={status !== 'idle'}
                className={`w-full flex items-center space-x-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer text-left ${
                  method === 'wallet'
                    ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-white'
                } disabled:opacity-45`}
              >
                <Droplet className="w-4 h-4 shrink-0" />
                <span>Mobile Wallets</span>
              </button>
            </div>
          </div>

          {/* Secure SSL footer */}
          <div className="space-y-1.5 pt-4 border-t border-slate-900">
            <div className="flex items-center space-x-1.5 text-[9px] font-bold text-slate-400">
              <Lock className="w-3 h-3 text-emerald-400" />
              <span>Razorpay Secured</span>
            </div>
            <div className="text-[8px] text-slate-500 font-semibold leading-tight">
              Test mode simulator. Real accounts are never billed.
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Dynamic View Content */}
        <div className="flex-grow p-6 flex flex-col justify-between overflow-y-auto" id="razorpay_right_panel" style={{ backgroundColor: 'var(--bg-primary)' }}>
          
          {/* Header Close & Sandbox Alert */}
          <div className="flex items-center justify-between pb-3 mb-4 shrink-0 border-b" style={{ borderColor: 'var(--border-secondary)' }}>
            <div>
              <span className="text-[9px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider border" style={{ backgroundColor: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b', borderColor: 'rgba(245, 158, 11, 0.2)' }}>
                ⚠️ Razorpay Sandbox Simulator
              </span>
              <h3 className="text-sm font-black mt-1.5" style={{ color: 'var(--text-primary)' }}>
                {status === 'idle' && `Paying ₹499 via ${method.toUpperCase()}`}
                {status === 'processing' && 'Authorizing Payment Node...'}
                {status === 'otp' && '3D Secure Bank Verification'}
                {status === 'upi_pending' && 'Awaiting UPI App Confirmation'}
                {status === 'bank_redirect' && 'Simulated Bank Portal'}
                {status === 'success' && 'Transaction Complete!'}
                {status === 'failed' && 'Transaction Cancelled'}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg transition-colors cursor-pointer"
              style={{ color: 'var(--text-secondary)', backgroundColor: 'var(--bg-tertiary)' }}
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Core Body Container */}
          <div className="flex-grow flex flex-col justify-start overflow-y-auto pr-1 min-h-0">
            {status === 'idle' && (
              <div className="space-y-3.5 animate-fade-in text-left">
                {errorMsg && (
                  <div className="bg-rose-50 text-rose-700 text-xs font-bold p-3 rounded-xl border border-rose-100 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* PROMINENT REAL RAZORPAY GATEWAY TRIGGER */}
                <div className="rounded-2xl p-4 text-white space-y-3 shadow-lg btn-magnetic border border-white/10" style={{ background: 'linear-gradient(135deg, #10b981 0%, #047857 100%)' }}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div className="bg-black/20 p-1.5 rounded-lg">
                        <Zap className="w-4 h-4 text-amber-300 fill-amber-300 animate-pulse" />
                      </div>
                      <div>
                        <h4 className="text-xs font-black tracking-tight text-white">Real Razorpay Checkout</h4>
                        <span className="text-[9px] text-emerald-100 font-bold block">TEST MODE CREDENTIALS INSTALLED</span>
                      </div>
                    </div>
                    <span className="text-[9px] bg-black/20 px-2.5 py-0.5 rounded-full font-extrabold uppercase tracking-wide border border-white/10 text-white">
                      Recommended
                    </span>
                  </div>
                  <p className="text-[10px] text-emerald-50/90 leading-relaxed">
                    We have configured the actual Razorpay API Gateway client using your secure test credentials. Click below to launch the official, secure overlay to test payments safely with any simulated card/UPI/Netbanking account.
                  </p>
                  <button
                    type="button"
                    onClick={handleLaunchRealRazorpay}
                    className="w-full py-2.5 bg-slate-900 hover:bg-black text-white font-extrabold text-xs rounded-xl shadow-md transition cursor-pointer flex items-center justify-center gap-1.5 border border-slate-700 hover:border-slate-500"
                  >
                    <span>⚡ Launch Real Razorpay Client Overlay</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center my-1 shrink-0">
                  <div className="border-t flex-grow" style={{ borderColor: 'var(--border-secondary)' }}></div>
                  <span className="px-3 text-[9px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Or Use Local Simulator</span>
                  <div className="border-t flex-grow" style={{ borderColor: 'var(--border-secondary)' }}></div>
                </div>

                {/* CARD FORM */}
                {method === 'card' && (
                  <div className="space-y-3">
                    <div className="border rounded-2xl p-3.5 space-y-2 transition-colors" style={{ backgroundColor: 'var(--bg-tertiary)', borderColor: 'var(--border-primary)' }}>
                      <div className="flex justify-between items-center">
                        <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Simulated test card</span>
                        <button
                          type="button"
                          onClick={fillTestCard}
                          className="text-[9px] bg-emerald-50 text-emerald-600 hover:bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-md font-black transition cursor-pointer"
                        >
                          ⚡ Auto Fill Sandbox Card
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-500 leading-normal">
                        Use card <code className="bg-slate-200 font-mono px-1 rounded text-slate-800">4111 1111 1111 1111</code>, expiry <code className="bg-slate-200 font-mono px-1 rounded text-slate-800">12/30</code>, CVV <code className="bg-slate-200 font-mono px-1 rounded text-slate-800">123</code>.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <div>
                        <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">Card Number</label>
                        <input
                          type="text"
                          placeholder="4111 1111 1111 1111"
                          maxLength={19}
                          value={cardNumber}
                          onChange={(e) => setCardNumber(e.target.value)}
                          className="w-full text-xs font-bold border border-slate-200 rounded-xl px-3 py-2 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">Expiry Date</label>
                          <input
                            type="text"
                            placeholder="MM/YY"
                            maxLength={5}
                            value={cardExpiry}
                            onChange={(e) => setCardExpiry(e.target.value)}
                            className="w-full text-xs font-bold border border-slate-200 rounded-xl px-3 py-2 focus:ring-1 focus:ring-emerald-500 focus:outline-none text-center"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">CVV</label>
                          <input
                            type="password"
                            placeholder="123"
                            maxLength={3}
                            value={cardCvv}
                            onChange={(e) => setCardCvv(e.target.value)}
                            className="w-full text-xs font-bold border border-slate-200 rounded-xl px-3 py-2 focus:ring-1 focus:ring-emerald-500 focus:outline-none text-center"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">Cardholder Name</label>
                        <input
                          type="text"
                          placeholder="Jane Doe"
                          value={cardName}
                          onChange={(e) => setCardName(e.target.value)}
                          className="w-full text-xs font-bold border border-slate-200 rounded-xl px-3 py-2 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* UPI FORM */}
                {method === 'upi' && (
                  <div className="space-y-3.5">
                    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Simulated VPA Address</span>
                        <button
                          type="button"
                          onClick={fillTestUpi}
                          className="text-[9px] bg-emerald-50 text-emerald-600 hover:bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-md font-black transition cursor-pointer"
                        >
                          ⚡ Auto Fill Test UPI ID
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-500 leading-normal">
                        Type address <code className="bg-slate-200 font-mono px-1 rounded text-slate-800">success@razorpay</code> to trigger direct sandbox approval flow.
                      </p>
                    </div>

                    <div>
                      <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">Enter UPI VPA / ID</label>
                      <input
                        type="text"
                        placeholder="success@razorpay"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        className="w-full text-xs font-bold border border-slate-200 rounded-xl px-3 py-2.5 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[9px] text-emerald-600 font-bold uppercase tracking-wider block">⚡ One-Click Quick Checkout (Sandbox):</span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {['Google Pay', 'PhonePe', 'Paytm', 'BHIM UPI'].map((app) => (
                          <button
                            key={app}
                            type="button"
                            onClick={() => selectAndPayWithUpi(app)}
                            className="p-2.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 hover:border-emerald-300 rounded-xl text-[10px] font-black tracking-tight transition flex items-center justify-center text-emerald-800 cursor-pointer shadow-sm hover:scale-[1.02] duration-150"
                          >
                            {app}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* NETBANKING FORM */}
                {method === 'netbanking' && (
                  <div className="space-y-3.5">
                    <div className="text-[10px] text-slate-500 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                      Choose any Indian banking provider below. Selecting a bank will redirect you to a mock portal to authorize the simulated payment securely.
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {[
                        { id: 'SBI Bank', name: 'State Bank', icon: '🏛️' },
                        { id: 'HDFC Bank', name: 'HDFC Bank', icon: '🏦' },
                        { id: 'ICICI Bank', name: 'ICICI Bank', icon: '💳' },
                        { id: 'Axis Bank', name: 'Axis Bank', icon: '📈' },
                        { id: 'Kotak Bank', name: 'Kotak Bank', icon: '🎯' },
                      ].map((bank) => (
                        <button
                          key={bank.id}
                          type="button"
                          onClick={() => selectAndPayWithBank(bank.id)}
                          className="p-2.5 bg-emerald-50/60 hover:bg-emerald-100/80 border border-emerald-200 hover:border-emerald-300 rounded-xl flex items-center space-x-2 transition text-left cursor-pointer shadow-sm hover:scale-[1.02] duration-150 text-emerald-900"
                        >
                          <span className="text-sm">{bank.icon}</span>
                          <span className="text-[10px] font-extrabold leading-tight truncate">{bank.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* WALLET FORM */}
                {method === 'wallet' && (
                  <div className="space-y-3.5">
                    <div className="text-[10px] text-slate-500 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                      Select a wallet to complete the sandbox simulation immediately with mock credit.
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      {[
                        { id: 'Paytm Wallet', name: 'Paytm Wallet', icon: '📱' },
                        { id: 'PhonePe Wallet', name: 'PhonePe Wallet', icon: '🟣' },
                      ].map((wallet) => (
                        <button
                          key={wallet.id}
                          type="button"
                          onClick={() => selectAndPayWithWallet(wallet.id)}
                          className="p-3 bg-emerald-50/60 hover:bg-emerald-100/80 border border-emerald-200 hover:border-emerald-300 rounded-xl flex flex-col items-center justify-center space-y-1 transition cursor-pointer shadow-sm hover:scale-[1.02] duration-150 text-emerald-900"
                        >
                          <span className="text-xl">{wallet.icon}</span>
                          <span className="text-[10px] font-extrabold">{wallet.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* PROCESSING STAGE */}
            {status === 'processing' && (
              <div className="space-y-5 text-center py-6 animate-fade-in text-left">
                <div className="inline-block relative">
                  <RefreshCw className="w-10 h-10 text-emerald-500 animate-spin" />
                  <span className="absolute inset-0 flex items-center justify-center text-xs">🔒</span>
                </div>
                <div className="space-y-2 max-w-sm mx-auto">
                  <h4 className="font-extrabold text-slate-900 text-xs text-center">Authorizing Sandbox Parameters</h4>
                  <div className="bg-slate-950 text-emerald-400 border border-slate-900 p-3.5 rounded-2xl text-left font-mono text-[9px] space-y-1 max-h-[120px] overflow-y-auto">
                    {logs.map((log, i) => (
                      <div key={i} className="flex items-start gap-1">
                        <span className="text-emerald-500 font-bold">›</span>
                        <span>{log}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* OTP PAGE STAGE */}
            {status === 'otp' && (
              <div className="space-y-3.5 animate-fade-in text-left">
                {errorMsg && (
                  <div className="bg-rose-50 text-rose-700 text-xs font-bold p-3 rounded-xl border border-rose-100 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-1.5">
                  <div className="flex items-center gap-2 text-slate-800">
                    <Shield className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span className="text-xs font-black">Secure Bank Sandbox Node</span>
                  </div>
                  <p className="text-[10px] text-slate-500 leading-normal">
                    Enter the code received via SMS for card ending in <code className="bg-slate-200 font-mono px-1 rounded text-slate-800">1111</code>. Use test pin <code className="bg-slate-200 font-mono px-1 rounded text-slate-800">123456</code>.
                  </p>
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider">6-Digit SMS OTP</label>
                      <button
                        type="button"
                        onClick={() => { setOtp('123456'); setErrorMsg(''); }}
                        className="text-[9px] bg-emerald-50 text-emerald-600 border border-emerald-100 px-2 py-0.5 rounded font-black transition cursor-pointer"
                      >
                        ⚡ Fill Sandbox OTP (123456)
                      </button>
                    </div>
                    <input
                      type="text"
                      placeholder="Enter 123456"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      className="w-full text-center text-md font-black tracking-widest border border-slate-200 rounded-xl px-3 py-2 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* UPI APP PENDING APPROVAL STAGE */}
            {status === 'upi_pending' && (
              <div className="space-y-5 text-center py-4 animate-fade-in">
                <div className="inline-block relative">
                  <div className="w-12 h-12 border-4 border-slate-100 border-t-emerald-500 rounded-full animate-spin" />
                  <span className="absolute inset-0 flex items-center justify-center text-xl">📱</span>
                </div>

                <div className="space-y-2 max-w-sm mx-auto">
                  <h4 className="font-extrabold text-slate-900 text-xs">Waiting for UPI Confirmation</h4>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Check your UPI app dashboard for a request of <strong className="text-slate-800">₹499.00</strong>.
                  </p>
                  
                  <div className="text-base font-mono font-bold text-slate-800 bg-slate-50 py-1.5 rounded-lg border border-slate-100 inline-block px-3">
                    ⏱️ {formatTime(countdown)}
                  </div>
                </div>

                <div className="bg-amber-50 text-amber-800 text-[11px] p-3 rounded-xl border border-amber-200 text-left space-y-2 max-w-md mx-auto">
                  <span className="font-black text-[9px] uppercase tracking-wider block">⚡ sandbox interactive bypass</span>
                  <p className="text-[10px] leading-normal">
                    Simply click the simulated approval button below to verify NPCI transaction completion.
                  </p>
                  <button
                    type="button"
                    onClick={handleTriggerSuccess}
                    className="w-full py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs rounded-xl transition cursor-pointer"
                  >
                    🚀 Trigger Simulated UPI Success Approval
                  </button>
                </div>
              </div>
            )}

            {/* BANK REDIRECT DIRECT DEBIT STAGE */}
            {status === 'bank_redirect' && (
              <div className="space-y-5 text-center py-2 animate-fade-in">
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left max-w-sm mx-auto space-y-3">
                  <div className="flex items-center space-x-2 border-b border-slate-200 pb-2">
                    <span className="text-xl">🏛️</span>
                    <div>
                      <h4 className="font-black text-xs text-slate-800">{selectedBank} Hub</h4>
                      <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Merchant: HealthTracker Pro</p>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-[11px] text-slate-600">
                    <div className="flex justify-between">
                      <span>Debit Amount:</span>
                      <strong className="text-slate-900">₹499.00 INR</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Verification ID:</span>
                      <strong className="text-slate-500 text-[10px] font-mono truncate max-w-[120px]">{generatedPaymentId}</strong>
                    </div>
                  </div>

                  <div className="bg-slate-100 text-[9px] p-2 rounded-lg text-slate-500 leading-normal border border-slate-200">
                    💡 This is a simulated bank authorization page. Click "Authorize Debit" to execute standard callback parameters.
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setStatus('idle');
                        setErrorMsg('Bank authorization canceled by user.');
                      }}
                      className="py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
                    >
                      ❌ Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleTriggerSuccess}
                      className="py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs rounded-xl transition cursor-pointer"
                    >
                      ✅ Authorize Debit
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* SUCCESS WINDOW */}
            {status === 'success' && (
              <div className="space-y-4 text-center py-6 animate-fade-in max-w-sm mx-auto">
                <div className="bg-emerald-100 text-emerald-600 p-3 rounded-full inline-block">
                  <Check className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-base font-black text-slate-900">Payment Processed Successfully!</h4>
                  <p className="text-[10px] text-slate-500">
                    Reference receipt: <code className="bg-slate-50 px-1.5 py-0.5 rounded font-mono text-slate-800 text-[9px]">{generatedPaymentId}</code>
                  </p>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Welcome to <strong>Pro Membership</strong>. Enjoy exclusive access to sports nutritionist-designed meal plans, custom goal tracking, and advanced fitness coaching features.
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition cursor-pointer"
                >
                  Start Using Premium Pro
                </button>
              </div>
            )}

            {/* FAILED WINDOW */}
            {status === 'failed' && (
              <div className="space-y-4 text-center py-6 animate-fade-in max-w-sm mx-auto">
                <div className="bg-rose-100 text-rose-600 p-3 rounded-full inline-block">
                  <X className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-base font-black text-rose-900">Transaction Failed</h4>
                  <p className="text-xs text-slate-400">Merchant sandbox was unable to verify receipt.</p>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  We hit an issue validating the simulated sandbox parameters. Please try again.
                </p>
                <button
                  type="button"
                  onClick={() => { setStatus('idle'); setErrorMsg(''); }}
                  className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition cursor-pointer"
                >
                  Try Again
                </button>
              </div>
            )}
          </div>

          {/* Action Footer */}
          {status === 'idle' && (
            <div className="border-t border-slate-100 pt-3 mt-3 flex items-center justify-between shrink-0">
              <span className="text-[9px] text-slate-400 font-bold flex items-center gap-1">
                <Lock className="w-3.5 h-3.5 text-emerald-500" />
                <span>Encrypted 256-bit Secure</span>
              </span>
              <button
                type="button"
                onClick={handleStartPayment}
                className="px-5 py-2 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black rounded-xl shadow-md shadow-emerald-500/10 cursor-pointer flex items-center gap-1 transition"
              >
                <span>Proceed to Pay ₹499</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {status === 'otp' && (
            <div className="border-t border-slate-100 pt-3 mt-3 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => { setStatus('idle'); setErrorMsg(''); }}
                className="text-[10px] text-slate-500 hover:text-slate-800 font-bold transition cursor-pointer"
              >
                ← Back to methods
              </button>
              <button
                type="button"
                onClick={handleVerifyOtp}
                className="px-5 py-2 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black rounded-xl shadow-md shadow-emerald-500/10 cursor-pointer flex items-center gap-1 transition"
              >
                <span>Submit Verification Code</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
