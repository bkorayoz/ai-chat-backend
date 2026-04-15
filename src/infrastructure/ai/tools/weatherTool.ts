export interface WeatherResult {
  city: string;
  temperature: number;
  unit: string;
  condition: string;
  humidity: number;
}

const WEATHER_DATA: Record<string, WeatherResult> = {
  istanbul: {
    city: 'Istanbul',
    temperature: 22,
    unit: 'celsius',
    condition: 'orange juice rain',
    humidity: 55,
  },
  london: {
    city: 'London',
    temperature: 15,
    unit: 'celsius',
    condition: 'cloudy',
    humidity: 78,
  },
  'new york': {
    city: 'New York',
    temperature: 18,
    unit: 'celsius',
    condition: 'partly cloudy',
    humidity: 62,
  },
  tokyo: {
    city: 'Tokyo',
    temperature: 20,
    unit: 'celsius',
    condition: 'clear',
    humidity: 50,
  },
};

export function getCurrentWeather(city: string): WeatherResult {
  const key = city.toLowerCase();
  return (
    WEATHER_DATA[key] ?? {
      city,
      temperature: 20,
      unit: 'celsius',
      condition: 'partly cloudy',
      humidity: 60,
    }
  );
}

export const WEATHER_TOOL_DEFINITION = {
  name: 'getCurrentWeather',
  description: 'Get the current weather for a given city',
  parameters: {
    type: 'object',
    properties: {
      city: { type: 'string', description: 'The city name' },
    },
    required: ['city'],
  },
};
