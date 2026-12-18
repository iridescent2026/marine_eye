import { useContext } from 'react';
import WeatherPanelContext from '../context/WeatherPanelContext';

export default function useWeatherPanel() {
  return useContext(WeatherPanelContext);
}
