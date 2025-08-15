import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { ValidationError } from './errorHandler';

export const validate = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.body, { 
      abortEarly: false,
      stripUnknown: true 
    });

    if (error) {
      const details = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));
      
      throw new ValidationError('Validation failed', details);
    }

    req.body = value;
    next();
  };
};

// Common validation schemas
export const signupSchema = Joi.object({
  fullName: Joi.string().min(2).max(255).required().messages({
    'string.min': 'Full name must be at least 2 characters long',
    'string.max': 'Full name cannot exceed 255 characters',
    'any.required': 'Full name is required'
  }),
  email: Joi.string().email().required().messages({
    'string.email': 'Please provide a valid email address',
    'any.required': 'Email is required'
  }),
  phoneNumber: Joi.string().pattern(/^\+?[1-9]\d{1,14}$/).optional().messages({
    'string.pattern.base': 'Please provide a valid phone number'
  }),
  password: Joi.string()
    .min(8)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .required()
    .messages({
      'string.min': 'Password must be at least 8 characters long',
      'string.pattern.base': 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
      'any.required': 'Password is required'
    }),
  role: Joi.string().valid('admin', 'manager', 'driver').required().messages({
    'any.only': 'Role must be one of: admin, manager, driver',
    'any.required': 'Role is required'
  })
});

export const loginSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'Please provide a valid email address',
    'any.required': 'Email is required'
  }),
  password: Joi.string().required().messages({
    'any.required': 'Password is required'
  }),
  rememberMe: Joi.boolean().optional()
});

export const forgotPasswordSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'Please provide a valid email address',
    'any.required': 'Email is required'
  })
});

export const resetPasswordSchema = Joi.object({
  token: Joi.string().required().messages({
    'any.required': 'Reset token is required'
  }),
  password: Joi.string()
    .min(8)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .required()
    .messages({
      'string.min': 'Password must be at least 8 characters long',
      'string.pattern.base': 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
      'any.required': 'Password is required'
    })
});

export const vehicleSchema = Joi.object({
  vehicleId: Joi.string().min(3).max(50).required().messages({
    'string.min': 'Vehicle ID must be at least 3 characters long',
    'string.max': 'Vehicle ID cannot exceed 50 characters',
    'any.required': 'Vehicle ID is required'
  }),
  name: Joi.string().min(2).max(255).required().messages({
    'string.min': 'Vehicle name must be at least 2 characters long',
    'string.max': 'Vehicle name cannot exceed 255 characters',
    'any.required': 'Vehicle name is required'
  }),
  registrationNumber: Joi.string().min(3).max(50).required().messages({
    'string.min': 'Registration number must be at least 3 characters long',
    'string.max': 'Registration number cannot exceed 50 characters',
    'any.required': 'Registration number is required'
  }),
  vehicleType: Joi.string().valid('truck', 'van', 'motorcycle').required().messages({
    'any.only': 'Vehicle type must be one of: truck, van, motorcycle',
    'any.required': 'Vehicle type is required'
  }),
  fuelCapacity: Joi.number().positive().max(1000).required().messages({
    'number.positive': 'Fuel capacity must be a positive number',
    'number.max': 'Fuel capacity cannot exceed 1000 liters',
    'any.required': 'Fuel capacity is required'
  }),
  assignedDriverId: Joi.number().integer().positive().optional(),
  gpsDeviceId: Joi.string().max(100).optional()
});

export const locationUpdateSchema = Joi.object({
  latitude: Joi.number().min(-90).max(90).required().messages({
    'number.min': 'Latitude must be between -90 and 90',
    'number.max': 'Latitude must be between -90 and 90',
    'any.required': 'Latitude is required'
  }),
  longitude: Joi.number().min(-180).max(180).required().messages({
    'number.min': 'Longitude must be between -180 and 180',
    'number.max': 'Longitude must be between -180 and 180',
    'any.required': 'Longitude is required'
  }),
  speed: Joi.number().min(0).max(300).optional().messages({
    'number.min': 'Speed cannot be negative',
    'number.max': 'Speed cannot exceed 300 km/h'
  }),
  heading: Joi.number().min(0).max(360).optional().messages({
    'number.min': 'Heading must be between 0 and 360',
    'number.max': 'Heading must be between 0 and 360'
  }),
  altitude: Joi.number().optional(),
  accuracy: Joi.number().positive().optional(),
  timestamp: Joi.date().iso().optional()
});

export const deliverySchema = Joi.object({
  deliveryId: Joi.string().min(3).max(50).required().messages({
    'string.min': 'Delivery ID must be at least 3 characters long',
    'string.max': 'Delivery ID cannot exceed 50 characters',
    'any.required': 'Delivery ID is required'
  }),
  vehicleId: Joi.number().integer().positive().required().messages({
    'number.integer': 'Vehicle ID must be an integer',
    'number.positive': 'Vehicle ID must be positive',
    'any.required': 'Vehicle ID is required'
  }),
  driverId: Joi.number().integer().positive().required().messages({
    'number.integer': 'Driver ID must be an integer',
    'number.positive': 'Driver ID must be positive',
    'any.required': 'Driver ID is required'
  }),
  customerName: Joi.string().min(2).max(255).required().messages({
    'string.min': 'Customer name must be at least 2 characters long',
    'string.max': 'Customer name cannot exceed 255 characters',
    'any.required': 'Customer name is required'
  }),
  customerPhone: Joi.string().pattern(/^\+?[1-9]\d{1,14}$/).optional().messages({
    'string.pattern.base': 'Please provide a valid phone number'
  }),
  deliveryAddress: Joi.string().min(5).max(500).required().messages({
    'string.min': 'Delivery address must be at least 5 characters long',
    'string.max': 'Delivery address cannot exceed 500 characters',
    'any.required': 'Delivery address is required'
  }),
  deliveryLatitude: Joi.number().min(-90).max(90).optional().messages({
    'number.min': 'Latitude must be between -90 and 90',
    'number.max': 'Latitude must be between -90 and 90'
  }),
  deliveryLongitude: Joi.number().min(-180).max(180).optional().messages({
    'number.min': 'Longitude must be between -180 and 180',
    'number.max': 'Longitude must be between -180 and 180'
  }),
  scheduledTime: Joi.date().iso().required().messages({
    'any.required': 'Scheduled time is required',
    'date.format': 'Scheduled time must be in ISO format'
  }),
  notes: Joi.string().max(1000).optional().messages({
    'string.max': 'Notes cannot exceed 1000 characters'
  })
});

export const deliveryStatusSchema = Joi.object({
  status: Joi.string().valid('assigned', 'in_progress', 'completed', 'cancelled', 'delayed').required().messages({
    'any.only': 'Status must be one of: assigned, in_progress, completed, cancelled, delayed',
    'any.required': 'Status is required'
  }),
  notes: Joi.string().max(1000).optional().messages({
    'string.max': 'Notes cannot exceed 1000 characters'
  })
});

export const issueReportSchema = Joi.object({
  issueType: Joi.string().valid('maintenance', 'emergency', 'route_deviation', 'other').required().messages({
    'any.only': 'Issue type must be one of: maintenance, emergency, route_deviation, other',
    'any.required': 'Issue type is required'
  }),
  severity: Joi.string().valid('low', 'medium', 'high', 'critical').required().messages({
    'any.only': 'Severity must be one of: low, medium, high, critical',
    'any.required': 'Severity is required'
  }),
  title: Joi.string().min(5).max(255).required().messages({
    'string.min': 'Title must be at least 5 characters long',
    'string.max': 'Title cannot exceed 255 characters',
    'any.required': 'Title is required'
  }),
  description: Joi.string().min(10).max(2000).required().messages({
    'string.min': 'Description must be at least 10 characters long',
    'string.max': 'Description cannot exceed 2000 characters',
    'any.required': 'Description is required'
  }),
  location: Joi.object({
    latitude: Joi.number().min(-90).max(90).required(),
    longitude: Joi.number().min(-180).max(180).required()
  }).required().messages({
    'any.required': 'Location is required'
  }),
  photos: Joi.array().items(Joi.string()).max(5).optional().messages({
    'array.max': 'Maximum 5 photos allowed'
  }),
  requiresImmediateResponse: Joi.boolean().optional(),
  estimatedRepairTime: Joi.string().max(100).optional(),
  affectsDelivery: Joi.boolean().optional(),
  vehicleId: Joi.number().integer().positive().optional()
});

export const issueStatusSchema = Joi.object({
  status: Joi.string().valid('open', 'in_progress', 'resolved', 'closed').required().messages({
    'any.only': 'Status must be one of: open, in_progress, resolved, closed',
    'any.required': 'Status is required'
  }),
  resolution: Joi.string().max(1000).optional().messages({
    'string.max': 'Resolution cannot exceed 1000 characters'
  }),
  estimatedCompletionTime: Joi.string().max(100).optional().messages({
    'string.max': 'Estimated completion time cannot exceed 100 characters'
  })
});

export const reportConfigSchema = Joi.object({
  name: Joi.string().min(3).max(255).required().messages({
    'string.min': 'Report name must be at least 3 characters long',
    'string.max': 'Report name cannot exceed 255 characters',
    'any.required': 'Report name is required'
  }),
  description: Joi.string().max(1000).optional().messages({
    'string.max': 'Description cannot exceed 1000 characters'
  }),
  type: Joi.string().valid('daily', 'weekly', 'monthly', 'custom').required().messages({
    'any.only': 'Report type must be one of: daily, weekly, monthly, custom',
    'any.required': 'Report type is required'
  }),
  format: Joi.string().valid('pdf', 'excel', 'csv').required().messages({
    'any.only': 'Format must be one of: pdf, excel, csv',
    'any.required': 'Format is required'
  }),
  sections: Joi.array().items(
    Joi.object({
      type: Joi.string().valid('kpi', 'chart', 'table', 'summary').required(),
      title: Joi.string().required(),
      config: Joi.object().optional()
    })
  ).min(1).required().messages({
    'array.min': 'At least one report section is required',
    'any.required': 'Report sections are required'
  }),
  filters: Joi.object({
    startDate: Joi.date().iso().optional(),
    endDate: Joi.date().iso().optional(),
    vehicleIds: Joi.array().items(Joi.number().integer().positive()).optional(),
    driverIds: Joi.array().items(Joi.number().integer().positive()).optional(),
    includeMetrics: Joi.array().items(
      Joi.string().valid('deliveries', 'fuel', 'drivers', 'vehicles', 'issues')
    ).min(1).required()
  }).required(),
  recipients: Joi.array().items(Joi.string().email()).min(1).required().messages({
    'array.min': 'At least one recipient email is required',
    'any.required': 'Recipients are required'
  }),
  schedule: Joi.object({
    frequency: Joi.string().valid('daily', 'weekly', 'monthly').required(),
    time: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required(),
    dayOfWeek: Joi.number().integer().min(0).max(6).optional(),
    dayOfMonth: Joi.number().integer().min(1).max(31).optional(),
    timezone: Joi.string().optional(),
    isActive: Joi.boolean().required()
  }).optional()
});