import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { 
  Truck, 
  MapPin, 
  Fuel, 
  Clock, 
  Phone, 
  Navigation, 
  CheckCircle,
  AlertTriangle,
  Package,
  User,
  Route,
  Gauge
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import LeafletMap from '@/components/map/LeafletMap';
import MobileLayout from '@/components/layout/MobileLayout';
import DeliveryCompletionModal from '@/components/delivery/DeliveryCompletionModal';
import IssueReportModal from '@/components/issues/IssueReportModal';

interface Delivery {
  id: string;
  deliveryId: string;
  customerName: string;
  customerPhone: string;
  address: string;
  latitude: number;
  longitude: number;
  scheduledTime: string;
  status: 'assigned' | 'in_progress' | 'completed' | 'cancelled' | 'delayed';
  notes?: string;
}

interface VehicleStatus {
  id: string;
  name: string;
  registrationNumber: string;
  vehicleType: string;
  status: string;
  fuelLevel: number;
  speed: number;
  location: {
    latitude: number;
    longitude: number;
  };
  lastUpdate: string;
}

const DriverDashboard: React.FC = () => {
  const { user } = useAuth();
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [vehicleStatus, setVehicleStatus] = useState<VehicleStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDelivery, setSelectedDelivery] = useState<string | null>(null);
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [deliveryToComplete, setDeliveryToComplete] = useState<Delivery | null>(null);
  const [showIssueModal, setShowIssueModal] = useState(false);

  useEffect(() => {
    fetchDriverData();
    
    // Set up real-time updates every 30 seconds
    const interval = setInterval(fetchDriverData, 30000);
    
    return () => clearInterval(interval);
  }, []);

  const fetchDriverData = async () => {
    try {
      const token = localStorage.getItem('trackwise_token');
      
      // Fetch assigned vehicle and deliveries
      const [vehicleResponse, deliveriesResponse] = await Promise.all([
        fetch('/api/vehicles?driverId=' + user?.id, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch('/api/deliveries/driver/' + user?.id, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      if (vehicleResponse.ok) {
        const vehicleData = await vehicleResponse.json();
        if (vehicleData.vehicles && vehicleData.vehicles.length > 0) {
          const vehicle = vehicleData.vehicles[0];
          setVehicleStatus({
            id: vehicle.id.toString(),
            name: vehicle.name,
            registrationNumber: vehicle.registration_number,
            vehicleType: vehicle.vehicle_type,
            status: vehicle.current_status || 'idle',
            fuelLevel: vehicle.fuel_level || 0,
            speed: vehicle.speed || 0,
            location: {
              latitude: vehicle.latitude || -1.2921,
              longitude: vehicle.longitude || 36.8219
            },
            lastUpdate: vehicle.last_location_update || new Date().toISOString()
          });
        }
      }

      if (deliveriesResponse.ok) {
        const deliveriesData = await deliveriesResponse.json();
        setDeliveries(deliveriesData.deliveries || []);
      }
    } catch (error) {
      console.error('Error fetching driver data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'assigned':
        return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      case 'in_progress':
        return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      case 'completed':
        return 'bg-green-500/10 text-green-500 border-green-500/20';
      case 'delayed':
        return 'bg-red-500/10 text-red-500 border-red-500/20';
      case 'cancelled':
        return 'bg-gray-500/10 text-gray-500 border-gray-500/20';
      default:
        return 'bg-gray-500/10 text-gray-500 border-gray-500/20';
    }
  };

  const getVehicleStatusColor = (status: string) => {
    switch (status) {
      case 'en-route':
        return 'text-green-600';
      case 'idle':
        return 'text-blue-600';
      case 'maintenance':
        return 'text-amber-600';
      case 'emergency':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  const getFuelLevelColor = (level: number) => {
    if (level < 25) return 'text-red-600';
    if (level < 50) return 'text-amber-600';
    return 'text-green-600';
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    });
  };

  const handleStartDelivery = async (deliveryId: string) => {
    try {
      const token = localStorage.getItem('trackwise_token');
      const response = await fetch(`/api/deliveries/${deliveryId}/status`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: 'in_progress' })
      });

      if (response.ok) {
        fetchDriverData(); // Refresh data
      }
    } catch (error) {
      console.error('Error starting delivery:', error);
    }
  };

  const handleCompleteDelivery = (delivery: Delivery) => {
    setDeliveryToComplete(delivery);
    setShowCompletionModal(true);
  };

  const handleDeliveryCompletion = async (completionData: any) => {
    try {
      const token = localStorage.getItem('trackwise_token');
      const response = await fetch(`/api/deliveries/${completionData.deliveryId}/complete`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(completionData)
      });

      if (response.ok) {
        fetchDriverData(); // Refresh data
        setShowCompletionModal(false);
        setDeliveryToComplete(null);
      } else {
        throw new Error('Failed to complete delivery');
      }
    } catch (error) {
      console.error('Error completing delivery:', error);
      throw error;
    }
  };

  const handleIssueReport = async (issueData: any) => {
    try {
      const token = localStorage.getItem('trackwise_token');
      const response = await fetch('/api/issues', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...issueData,
          vehicleId: vehicleStatus ? parseInt(vehicleStatus.id) : undefined
        })
      });

      if (response.ok) {
        setShowIssueModal(false);
        // Show success message
        alert('Issue reported successfully. Dispatch has been notified.');
      } else {
        throw new Error('Failed to report issue');
      }
    } catch (error) {
      console.error('Error reporting issue:', error);
      throw error;
    }
  };

  const openNavigation = (latitude: number, longitude: number) => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
    window.open(url, '_blank');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <MobileLayout title="Driver Dashboard">
      <div className="p-4 space-y-6">
        {/* Welcome Message */}
        <div className="text-center py-2">
          <p className="text-muted-foreground">Welcome back, {user?.fullName}</p>
        </div>

      {/* Vehicle Status Card */}
      {vehicleStatus && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Truck className="w-5 h-5" />
              {vehicleStatus.name}
            </CardTitle>
            <CardDescription>{vehicleStatus.registrationNumber}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Gauge className="w-4 h-4" />
                  Status
                </div>
                <div className={`font-medium capitalize ${getVehicleStatusColor(vehicleStatus.status)}`}>
                  {vehicleStatus.status.replace('-', ' ')}
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Route className="w-4 h-4" />
                  Speed
                </div>
                <div className="font-medium">
                  {vehicleStatus.speed} km/h
                </div>
              </div>
            </div>

            {/* Fuel Level */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Fuel className="w-4 h-4" />
                  Fuel Level
                </div>
                <span className={`font-medium ${getFuelLevelColor(vehicleStatus.fuelLevel)}`}>
                  {vehicleStatus.fuelLevel}%
                </span>
              </div>
              <Progress 
                value={vehicleStatus.fuelLevel} 
                className="h-2"
              />
              {vehicleStatus.fuelLevel < 25 && (
                <div className="flex items-center gap-2 text-sm text-red-600">
                  <AlertTriangle className="w-4 h-4" />
                  Low fuel - Please refuel soon
                </div>
              )}
            </div>

            <div className="text-xs text-muted-foreground">
              Last updated: {formatTime(vehicleStatus.lastUpdate)}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Today's Deliveries */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="w-5 h-5" />
            Today's Deliveries
            <Badge variant="outline" className="ml-auto">
              {deliveries.length} total
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {deliveries.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Package className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No deliveries assigned for today</p>
              <p className="text-sm">Check back later or contact dispatch</p>
            </div>
          ) : (
            <div className="space-y-4">
              {deliveries.map((delivery) => (
                <Card key={delivery.id} className="border-l-4 border-l-primary">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h4 className="font-medium">{delivery.customerName}</h4>
                        <p className="text-sm text-muted-foreground">
                          {delivery.deliveryId}
                        </p>
                      </div>
                      <Badge variant="outline" className={getStatusColor(delivery.status)}>
                        {delivery.status.replace('_', ' ')}
                      </Badge>
                    </div>

                    <div className="space-y-2 mb-4">
                      <div className="flex items-start gap-2">
                        <MapPin className="w-4 h-4 mt-0.5 text-muted-foreground" />
                        <span className="text-sm">{delivery.address}</span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm">
                          {formatDate(delivery.scheduledTime)} at {formatTime(delivery.scheduledTime)}
                        </span>
                      </div>

                      {delivery.customerPhone && (
                        <div className="flex items-center gap-2">
                          <Phone className="w-4 h-4 text-muted-foreground" />
                          <a 
                            href={`tel:${delivery.customerPhone}`}
                            className="text-sm text-primary hover:underline"
                          >
                            {delivery.customerPhone}
                          </a>
                        </div>
                      )}
                    </div>

                    {delivery.notes && (
                      <div className="mb-4 p-2 bg-muted rounded text-sm">
                        <strong>Notes:</strong> {delivery.notes}
                      </div>
                    )}

                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openNavigation(delivery.latitude, delivery.longitude)}
                        className="flex-1"
                      >
                        <Navigation className="w-4 h-4 mr-2" />
                        Navigate
                      </Button>

                      {delivery.status === 'assigned' && (
                        <Button
                          size="sm"
                          onClick={() => handleStartDelivery(delivery.id)}
                          className="flex-1"
                        >
                          Start Delivery
                        </Button>
                      )}

                      {delivery.status === 'in_progress' && (
                        <Button
                          size="sm"
                          onClick={() => handleCompleteDelivery(delivery)}
                          className="flex-1 bg-green-600 hover:bg-green-700"
                        >
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Complete
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <Button 
              variant="outline" 
              className="h-16 flex-col"
              onClick={() => setShowIssueModal(true)}
            >
              <AlertTriangle className="w-6 h-6 mb-2" />
              Report Issue
            </Button>
            <Button 
              variant="outline" 
              className="h-16 flex-col"
              onClick={() => window.open('tel:+254700000000')}
            >
              <Phone className="w-6 h-6 mb-2" />
              Call Dispatch
            </Button>
            <Button 
              variant="outline" 
              className="h-16 flex-col"
              onClick={() => window.open('https://maps.google.com/maps?q=fuel+station+near+me')}
            >
              <Fuel className="w-6 h-6 mb-2" />
              Find Fuel Station
            </Button>
            <Button variant="outline" className="h-16 flex-col">
              <User className="w-6 h-6 mb-2" />
              Update Status
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Mini Map */}
      {vehicleStatus && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Current Location</CardTitle>
          </CardHeader>
          <CardContent>
            <LeafletMap
              vehicles={[{
                id: vehicleStatus.id,
                name: vehicleStatus.name,
                driver: user?.fullName,
                status: vehicleStatus.status,
                vehicleType: vehicleStatus.vehicleType,
                location: vehicleStatus.location,
                fuel: vehicleStatus.fuelLevel,
                speed: vehicleStatus.speed,
                lastUpdate: formatTime(vehicleStatus.lastUpdate)
              }]}
              center={[vehicleStatus.location.latitude, vehicleStatus.location.longitude]}
              zoom={15}
              className="w-full h-64"
            />
          </CardContent>
        </Card>
      )}

      {/* Delivery Completion Modal */}
      <DeliveryCompletionModal
        delivery={deliveryToComplete}
        isOpen={showCompletionModal}
        onClose={() => {
          setShowCompletionModal(false);
          setDeliveryToComplete(null);
        }}
        onComplete={handleDeliveryCompletion}
      />

      {/* Issue Report Modal */}
      <IssueReportModal
        isOpen={showIssueModal}
        onClose={() => setShowIssueModal(false)}
        onSubmit={handleIssueReport}
        vehicleInfo={vehicleStatus ? {
          id: vehicleStatus.id,
          name: vehicleStatus.name,
          registrationNumber: vehicleStatus.registrationNumber,
          location: vehicleStatus.location
        } : undefined}
      />
      </div>
    </MobileLayout>
  );
};

export default DriverDashboard;