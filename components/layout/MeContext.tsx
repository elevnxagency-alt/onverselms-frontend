'use client';
import { createContext, useContext } from 'react';
import type { User } from '@/types/api';

/** The signed-in user. Shell loads it once and every page reads it from here. */
export const MeContext = createContext<User | null>(null);
export const useMe = () => useContext(MeContext);
