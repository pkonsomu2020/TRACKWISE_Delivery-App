import React, { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  AlertTriangle, 
  Wrench, 
  Route, 
  Phone, 
  Camera, 
  MapPin,
  Clock,
  X,
  Zap,
  Fuel,
  Car,
  Navigation
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

interface IssueReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (issueData: IssueReportData) => Promise<void>;
  vehicleInfo?: {
    id: string;
    name: string;
    registrationNumber: string;
    location: {
      latitude: number;
      longitude: number;
    };
  };
}

interface IssueReportData {
  issueType: 'maintenance' | 'emergency' | 'route_deviation' | 'other';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  location: {
    latitude: number;
    longitude: number;
  };
  photos: string[];
  requiresImmediateResponse: boolean;
  estimatedRepairTime?: string;
  affectsDelivery: boolean;
}

const IssueReportModal: React.FC<IssueReportModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  vehicleInfo
}) => {
  const { user } = useAuth();
  const [issueType, setIssueType] = useState<string>('');
  const [severity, setSeverity] = useState<string>('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [requiresImmediateResponse, setRequiresImmediateResponse] = useState(false);
  const [estimatedRepairTime, setEstimatedRepairTime] = useState('');
  const [affectsDelivery, setAffectsDelivery] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<{latitude: number, longitude: number} | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Get current location on modal open
  React.useEffect(() => {
    if (isOpen && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCurrentLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
        },
        (error) => {
          console.error('Error getting location:', error);
          // Fallback to vehicle location if available
          if (vehicleInfo?.location) {
            setCurrentLocation(vehicleInfo.location);
          }
        }
      );
    }
  }, [isOpen, vehicleInfo]);

  const issueTypes = [
    {
      id: 'maintenance',
      label: 'Vehicle Maintenance',
      icon: Wrench,
      description: 'Engine problems, tire issues, mechanical failures',
      color: 'bg-amber-50 text-amber-700 border-amber-200'
    },
    {
      id: 'emergency',
      label: 'Emergency',
      icon: AlertTriangle,
      description: 'Accidents, breakdowns, safety concerns',
      color: 'bg-red-50 text-red-700 border-red-200'
    },
    {
      id: 'route_deviation',
      label: 'Route Issues',
      icon: Route,
      description: 'Road closures, traffic, navigation problems',
      color: 'bg-blue-50 text-blue-700 border-blue-200'
    },
    {
      id: 'other',
      label: 'Other Issue',
      icon: Zap,
      description: 'Customer issues, delivery problems, other concerns',
      color: 'bg-gray-50 text-gray-700 border-gray-200'
    }
  ];

  const severityLevels = [
    { id: 'low', label: 'Low', color: 'bg-green-50 text-green-700 border-green-200', description: 'Minor issue, can continue' },
    { id: 'medium', label: 'Medium', color: 'bg-yellow-50 text-yellow-700 border-yellow-200', description: 'Moderate issue, needs attention' },
    { id: 'high', label: 'High', color: 'bg-orange-50 text-orange-700 border-orange-200', description: 'Serious issue, affects operations' },
    { id: 'critical', label: 'Critical', color: 'bg-red-50 text-red-700 border-red-200', description: 'Immediate attention required' }
  ];

  const commonIssues = {
    maintenance: [
      'Engine overheating',
      'Tire puncture/damage',
      'Brake problems',
      'Battery issues',
      'Oil leak',
      'Strange noises',
      'Dashboard warning lights'
    ],
    emergency: [
      'Vehicle breakdown',
      'Traffic accident',
      'Medical emergency',
      'Security concern',
      'Vehicle theft/vandalism',
      'Fire/smoke',
      'Dangerous road conditions'
    ],
    route_deviation: [
      'Road closure',
      'Heavy traffic jam',
      'GPS navigation error',
      'Bridge/tunnel closure',
      'Weather conditions',
      'Construction work',
      'Wrong address/location'
    ],
    other: [
      'Customer not available',
      'Delivery address issues',
      'Package damage',
      'Documentation problems',
      'Communication issues',
      'Fuel shortage',
      'Driver fatigue'
    ]
  };

  const resetForm = () => {
    setIssueType('');
    setSeverity('');
    setTitle('');
    setDescription('');
    setPhotos([]);
    setRequiresImmediateResponse(false);
    setEstimatedRepairTime('');
    setAffectsDelivery(false);
    setCurrentLocation(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handlePhotoCapture = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    Array.from(files).forEach(file => {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          const result = e.target?.result as string;
          setPhotos(prev => [...prev, result]);
        };
        reader.readAsDataURL(file);
      }
    });
  };

  const removePhoto = (index: number) => {
    setPhotos(prev => prev.filter((_, i) => i !== index));
  };

  const handleQuickIssue = (issueTitle: string) => {
    setTitle(issueTitle);
    
    // Auto-set severity based on issue type
    if (issueType === 'emergency') {
      setSeverity('critical');
      setRequiresImmediateResponse(true);
      setAffectsDelivery(true);
    } else if (issueType === 'maintenance') {
      setSeverity('medium');
      setAffectsDelivery(true);
    } else if (issueType === 'route_deviation') {
      setSeverity('medium');
      setAffectsDelivery(true);
    } else {
      setSeverity('low');
    }
  };

  const handleSubmit = async () => {
    if (!issueType || !severity || !title.trim() || !description.trim()) {
      alert('Please fill in all required fields');
      return;
    }

    if (!currentLocation) {
      alert('Unable to get current location. Please try again.');
      return;
    }

    setIsSubmitting(true);

    try {
      const issueData: IssueReportData = {
        issueType: issueType as any,
        severity: severity as any,
        title: title.trim(),
        description: description.trim(),
        location: currentLocation,
        photos,
        requiresImmediateResponse,
        estimatedRepairTime: estimatedRepairTime || undefined,
        affectsDelivery
      };

      await onSubmit(issueData);
      handleClose();
    } catch (error) {
      console.error('Error submitting issue:', error);
      alert('Failed to submit issue report. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const callEmergency = () => {
    window.open('tel:999'); // Emergency number
  };

  const callDispatch = () => {
    window.open('tel:+254700000000'); // Dispatch number
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" />
            Report Issue
          </DialogTitle>
          <DialogDescription>
            Report vehicle, route, or delivery issues for immediate assistance
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Emergency Actions */}
          <Card className="border-red-200 bg-red-50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-red-800">Need immediate help?</span>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={callEmergency}
                  className="flex-1"
                >
                  <Phone className="w-4 h-4 mr-2" />
                  Emergency (999)
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={callDispatch}
                  className="flex-1"
                >
                  <Phone className="w-4 h-4 mr-2" />
                  Dispatch
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Vehicle Info */}
          {vehicleInfo && (
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-sm">
                  <Car className="w-4 h-4 text-muted-foreground" />
                  <span>{vehicleInfo.name} ({vehicleInfo.registrationNumber})</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="w-4 h-4" />
                  <span>Current location will be included</span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Issue Type Selection */}
          {!issueType ? (
            <div className="space-y-3">
              <Label className="text-base font-medium">What type of issue are you reporting?</Label>
              <div className="grid grid-cols-1 gap-3">
                {issueTypes.map((type) => (
                  <Button
                    key={type.id}
                    variant="outline"
                    className={`h-auto p-4 justify-start text-left ${type.color}`}
                    onClick={() => setIssueType(type.id)}
                  >
                    <div className="flex items-start gap-3">
                      <type.icon className="w-5 h-5 mt-0.5" />
                      <div>
                        <div className="font-medium">{type.label}</div>
                        <div className="text-xs opacity-80">{type.description}</div>
                      </div>
                    </div>
                  </Button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Selected Issue Type */}
              <div className="flex items-center justify-between">
                <Badge variant="outline" className={issueTypes.find(t => t.id === issueType)?.color}>
                  {issueTypes.find(t => t.id === issueType)?.label}
                </Badge>
                <Button variant="ghost" size="sm" onClick={() => setIssueType('')}>
                  Change
                </Button>
              </div>

              {/* Quick Issue Selection */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Common issues (tap to select):</Label>
                <div className="flex flex-wrap gap-2">
                  {commonIssues[issueType as keyof typeof commonIssues]?.map((issue, index) => (
                    <Button
                      key={index}
                      variant="outline"
                      size="sm"
                      className="text-xs h-8"
                      onClick={() => handleQuickIssue(issue)}
                    >
                      {issue}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Issue Title */}
              <div className="space-y-2">
                <Label htmlFor="title">Issue Title *</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Brief description of the issue"
                />
              </div>

              {/* Severity Selection */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Severity Level *</Label>
                <div className="grid grid-cols-2 gap-2">
                  {severityLevels.map((level) => (
                    <Button
                      key={level.id}
                      variant={severity === level.id ? "default" : "outline"}
                      size="sm"
                      className={severity === level.id ? '' : level.color}
                      onClick={() => setSeverity(level.id)}
                    >
                      <div className="text-center">
                        <div className="font-medium">{level.label}</div>
                        <div className="text-xs opacity-80">{level.description}</div>
                      </div>
                    </Button>
                  ))}
                </div>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">Detailed Description *</Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Provide detailed information about the issue..."
                  rows={3}
                />
              </div>

              {/* Photos */}
              <div className="space-y-2">
                <Label>Photos (optional)</Label>
                <Button
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full"
                >
                  <Camera className="w-4 h-4 mr-2" />
                  Take Photos
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  multiple
                  onChange={handlePhotoCapture}
                  className="hidden"
                />
                
                {photos.length > 0 && (
                  <div className="grid grid-cols-2 gap-2">
                    {photos.map((photo, index) => (
                      <div key={index} className="relative">
                        <img
                          src={photo}
                          alt={`Issue photo ${index + 1}`}
                          className="w-full h-24 object-cover rounded border"
                        />
                        <Button
                          variant="destructive"
                          size="sm"
                          className="absolute top-1 right-1 h-6 w-6 p-0"
                          onClick={() => removePhoto(index)}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Additional Options */}
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="immediateResponse"
                    checked={requiresImmediateResponse}
                    onChange={(e) => setRequiresImmediateResponse(e.target.checked)}
                    className="rounded"
                  />
                  <Label htmlFor="immediateResponse" className="text-sm">
                    Requires immediate response
                  </Label>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="affectsDelivery"
                    checked={affectsDelivery}
                    onChange={(e) => setAffectsDelivery(e.target.checked)}
                    className="rounded"
                  />
                  <Label htmlFor="affectsDelivery" className="text-sm">
                    Affects current deliveries
                  </Label>
                </div>

                {issueType === 'maintenance' && (
                  <div className="space-y-2">
                    <Label htmlFor="repairTime" className="text-sm">
                      Estimated repair time (optional)
                    </Label>
                    <Input
                      id="repairTime"
                      value={estimatedRepairTime}
                      onChange={(e) => setEstimatedRepairTime(e.target.value)}
                      placeholder="e.g., 30 minutes, 2 hours"
                    />
                  </div>
                )}
              </div>

              {/* Submit Button */}
              <div className="flex gap-2 pt-4">
                <Button variant="outline" onClick={handleClose} className="flex-1">
                  Cancel
                </Button>
                <Button 
                  onClick={handleSubmit} 
                  disabled={isSubmitting}
                  className={`flex-1 ${
                    severity === 'critical' || issueType === 'emergency'
                      ? 'bg-red-600 hover:bg-red-700' 
                      : 'bg-primary hover:bg-primary/90'
                  }`}
                >
                  {isSubmitting ? 'Submitting...' : 'Submit Report'}
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default IssueReportModal;