import { createContext, useContext } from 'react'
import { createDefaultSettings } from './settings'

export const SettingsContext = createContext(createDefaultSettings())

export const useSettings = () => useContext(SettingsContext)
