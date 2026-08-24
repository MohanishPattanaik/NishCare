import React, { useState, useRef, useEffect } from 'react';
import { User, UserRole } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { ThemeToggle } from './common/ThemeToggle';
import {
  Activity,
  Calendar,
  Mail,
  Shield,
  Stethoscope,
  User as UserIcon,
  ChevronDown,
  UserPlus,
  LogIn,
  LogOut,
  Home,
  Menu,
  X,
  Check
} from 'lucide-react';

export type AppView = 'landing' | 'patient' | 'doctor' | 'admin';

interface Props {
  currentUser: User;
  users: User[];
  onSelectUser: (user: User) => void;
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onOpenEmails: () => void;
  onOpenCalendar: () => void;
  onOpenRegister: (defaultRole?: UserRole) => void;
  onOpenLogin: (defaultRole?: UserRole) => void;
  unreadEmailsCount?: number;
}

export const Navbar: React.FC<Props> = ({
  currentUser,
  users,
  onSelectUser,
  activeView,
  onSelectView,
  onOpenEmails,
  onOpenCalendar,
  onOpenRegister,
  onOpenLogin,
  unreadEmailsCount = 0
}) => {
  const { firebaseUser, signOut } = useAuth();
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  // Close profile dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSignOut = async () => {
    await signOut();
    setIsProfileMenuOpen(false);
    setIsMobileMenuOpen(false);
    const firstPatient = users.find(u => u.role === 'patient') || users[0];
    if (firstPatient) onSelectUser(firstPatient);
  };

  const navItems: { view: AppView; label: string; icon: React.ReactNode }[] = [
    { view: 'landing', label: 'Home', icon: <Home className="w-3.5 h-3.5" /> },
    { view: 'patient', label: 'Patient Portal', icon: <UserIcon className="w-3.5 h-3.5" /> },
    { view: 'doctor', label: 'Doctor Hub', icon: <Stethoscope className="w-3.5 h-3.5" /> },
    { view: 'admin', label: 'Operations', icon: <Shield className="w-3.5 h-3.5" /> }
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200/80 dark:border-slate-800 transition-colors duration-150">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-6">
        
        {/* --- BRAND / LOGO --- */}
        <div className="flex items-center gap-8 shrink-0">
          <button
            id="navbar-brand-button"
            onClick={() => {
              onSelectView('landing');
              setIsMobileMenuOpen(false);
            }}
            className="flex items-center gap-2.5 cursor-pointer text-left group focus:outline-none"
          >
            <div className="w-8 h-8 rounded-lg bg-blue-600 dark:bg-blue-500 flex items-center justify-center text-white shadow-xs group-hover:bg-blue-700 transition-colors">
              <Activity className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
                NishCare
              </span>
              <span className="hidden lg:inline text-[11px] text-slate-400 dark:text-slate-500 font-normal">
                Clinical Workspace
              </span>
            </div>
          </button>

          {/* --- OPTION 2: CLEAN LINE MINIMALIST DESKTOP NAVIGATION --- */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-medium">
            {navItems.map((item) => {
              const isActive = activeView === item.view;
              return (
                <button
                  key={item.view}
                  id={`navbar-nav-${item.view}`}
                  onClick={() => onSelectView(item.view)}
                  className={`relative py-4 flex items-center gap-1.5 cursor-pointer transition-colors duration-150 focus:outline-none ${
                    isActive
                      ? 'text-blue-600 dark:text-blue-400 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {/* Clean active indicator dot / line */}
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-blue-600 dark:bg-blue-400 rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* --- RIGHT ACTIONS & PROFILE --- */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Quick Calendar Tool */}
          <button
            id="navbar-calendar-button"
            onClick={onOpenCalendar}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5 cursor-pointer text-xs focus:outline-none"
            title="Google Calendar Integration"
            aria-label="Calendar"
          >
            <Calendar className="w-4 h-4" />
            <span className="hidden xl:inline">Calendar</span>
          </button>

          {/* Quick Email Outbox */}
          <button
            id="navbar-emails-button"
            onClick={onOpenEmails}
            className="relative p-2 rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5 cursor-pointer text-xs focus:outline-none"
            title="SendGrid Email Logs"
            aria-label="Email Logs"
          >
            <Mail className="w-4 h-4" />
            <span className="hidden xl:inline">Outbox</span>
            {unreadEmailsCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-4 h-4 px-1 bg-blue-600 text-white rounded-full text-[9px] font-bold">
                {unreadEmailsCount}
              </span>
            )}
          </button>

          {/* Theme Mode Toggle */}
          <div className="pl-1 border-l border-slate-200 dark:border-slate-800">
            <ThemeToggle />
          </div>

          {/* User Account & Persona Menu */}
          <div className="relative pl-1 border-l border-slate-200 dark:border-slate-800" ref={profileMenuRef}>
            <button
              id="navbar-user-profile-button"
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
              className="flex items-center gap-2 py-1 px-1.5 sm:px-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer focus:outline-none"
              aria-expanded={isProfileMenuOpen}
              aria-label="User Account Menu"
            >
              <img
                src={
                  currentUser?.avatar ||
                  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
                }
                alt={currentUser?.name || 'User'}
                className="w-7 h-7 rounded-full object-cover ring-1 ring-slate-200 dark:ring-slate-700 shrink-0"
              />
              <div className="hidden sm:flex items-center gap-1.5 text-left leading-none">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[100px]">
                  {currentUser?.name || 'User'}
                </span>
                <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                  {currentUser?.role || 'patient'}
                </span>
              </div>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-400 dark:text-slate-500 transition-transform duration-150 ${
                  isProfileMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {/* Profile & Auth Dropdown */}
            {isProfileMenuOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-2 z-50 text-xs">
                {/* Active User Header */}
                <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-100 dark:border-slate-800 mb-2">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={
                        currentUser?.avatar ||
                        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
                      }
                      alt={currentUser?.name || 'User'}
                      className="w-9 h-9 rounded-full object-cover ring-1 ring-slate-200 dark:ring-slate-700"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-slate-900 dark:text-white truncate">
                          {currentUser?.name || 'User'}
                        </span>
                        <span className="text-[9px] uppercase px-1.5 py-0.5 rounded font-bold bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300">
                          {currentUser?.role || 'patient'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {currentUser?.email}
                      </p>
                      {firebaseUser && (
                        <span className="inline-flex items-center gap-1 text-[9px] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          Authenticated
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Persona Switcher List */}
                <div className="px-2 py-1 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                  Switch Account / Persona
                </div>
                <div className="max-h-48 overflow-y-auto space-y-0.5 mb-2">
                  {users.filter((u): u is User => Boolean(u && u.id)).map((u, idx) => {
                    const isSelected = u.id === currentUser?.id;
                    return (
                      <button
                        key={`${u.id}-${idx}`}
                        onClick={() => {
                          onSelectUser(u);
                          onSelectView(u.role);
                          setIsProfileMenuOpen(false);
                        }}
                        className={`w-full text-left px-2.5 py-2 rounded-lg flex items-center gap-2 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-900 dark:text-blue-300 font-semibold'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <img
                          src={u.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}
                          alt={u.name}
                          className="w-5 h-5 rounded-full object-cover shrink-0"
                        />
                        <div className="flex-1 truncate">
                          <div className="flex items-center justify-between">
                            <span className="truncate text-xs">{u.name}</span>
                            <span className="text-[9px] uppercase px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-bold ml-1">
                              {u.role}
                            </span>
                          </div>
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                {/* Auth Actions */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
                  <button
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      onOpenLogin(activeView === 'doctor' ? 'doctor' : activeView === 'admin' ? 'admin' : 'patient');
                    }}
                    className="w-full py-1.5 px-3 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>Sign In to Another Account</span>
                  </button>

                  <button
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      onOpenRegister(activeView === 'doctor' ? 'doctor' : 'patient');
                    }}
                    className="w-full py-1.5 px-3 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Create New Account</span>
                  </button>

                  {firebaseUser && (
                    <button
                      onClick={handleSignOut}
                      className="w-full py-1.5 px-3 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle Button */}
          <button
            id="navbar-mobile-toggle"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            aria-label="Toggle Navigation Menu"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* --- MOBILE NAVIGATION DRAWER --- */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 space-y-2 shadow-lg">
          <div className="flex flex-col space-y-1">
            {navItems.map((item) => {
              const isActive = activeView === item.view;
              return (
                <button
                  key={item.view}
                  onClick={() => {
                    onSelectView(item.view);
                    setIsMobileMenuOpen(false);
                  }}
                  className={`p-2.5 rounded-lg text-xs font-medium flex items-center justify-between transition cursor-pointer ${
                    isActive
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 font-semibold'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {item.icon}
                    <span>{item.label}</span>
                  </div>
                  {isActive && <div className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />}
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <button
              onClick={() => {
                setIsMobileMenuOpen(false);
                onOpenLogin();
              }}
              className="flex-1 py-2 px-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" /> Sign In
            </button>
            <button
              onClick={() => {
                setIsMobileMenuOpen(false);
                onOpenRegister();
              }}
              className="flex-1 py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" /> Sign Up
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
