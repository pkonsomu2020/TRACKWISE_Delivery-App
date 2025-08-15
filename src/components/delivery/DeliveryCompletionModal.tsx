import React, { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Camera, 
  Upload, 
  X, 
  CheckCircle, 
  AlertTriangle,
  User,
  Package,
  MapPin,
  Clock
} from 'lucide-react';
import SignatureCanvas, { SignatureCanvasRef } from '@/components/ui/signature-canvas';

interface Delivery {
  id: string;
  deliveryId: string;
  customerName: string;
  customerPhone: string;
  address: string;
  scheduledTime: string;
  notes?: string;
}

interface DeliveryCompletionModalProps {
  delivery: Delivery | null;
  isOpen: boolean;
  onClose: () => void;
  onComplete: (completionData: DeliveryCompletionData) => Promise<void>;
}

interface DeliveryCompletionData {
  deliveryId: string;
  status: 'completed' | 'failed';
  customerName?: string;
  customerSignature?: string;
  deliveryPhotos: string[];
  notes?: string;
  failureReason?: string;
}

const DeliveryCompletionModal: React.FC<DeliveryCompletionModalProps> = ({
  delivery,
  isOpen,
  onClose,
  onComplete
}) => {
  const [completionType, setCompletionType] = useState<'completed' | 'failed' | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [notes, setNotes] = useState('');
  const [failureReason, setFailureReason] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const signatureRef = useRef<SignatureCanvasRef>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetForm = () => {
    setCompletionType(null);
    setCustomerName('');
    setNotes('');
    setFailureReason('');
    setPhotos([]);
    if (signatureRef.current) {
      signatureRef.current.clear();
    }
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

  const clearSignature = () => {
    if (signatureRef.current) {
      signatureRef.current.clear();
    }
  };

  const handleSubmit = async () => {
    if (!delivery || !completionType) return;

    // Validation
    if (completionType === 'completed') {
      if (!customerName.trim()) {
        alert('Please enter the customer name');
        return;
      }
      if (signatureRef.current?.isEmpty()) {
        alert('Please capture customer signature');
        return;
      }
      if (photos.length === 0) {
        alert('Please take at least one delivery photo');
        return;
      }
    } else if (completionType === 'failed') {
      if (!failureReason.trim()) {
        alert('Please provide a reason for delivery failure');
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const completionData: DeliveryCompletionData = {
        deliveryId: delivery.id,
        status: completionType,
        deliveryPhotos: photos,
        notes: notes.trim() || undefined
      };

      if (completionType === 'completed') {
        completionData.customerName = customerName.trim();
        completionData.customerSignature = signatureRef.current?.toDataURL();
      } else {
        completionData.failureReason = failureReason.trim();
      }

      await onComplete(completionData);
      handleClose();
    } catch (error) {
      console.error('Error completing delivery:', error);
      alert('Failed to complete delivery. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!delivery) return null;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="w-5 h-5" />
            Complete Delivery
          </DialogTitle>
          <DialogDescription>
            {delivery.deliveryId} - {delivery.customerName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Delivery Info */}
          <Card>
            <CardContent className="p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <MapPin className="w-4 h-4 text-muted-foreground" />
                <span>{delivery.address}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Clock className="w-4 h-4 text-muted-foreground" />
                <span>{new Date(delivery.scheduledTime).toLocaleString()}</span>
              </div>
              {delivery.notes && (
                <div className="text-sm text-muted-foreground">
                  <strong>Notes:</strong> {delivery.notes}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Completion Type Selection */}
          {!completionType && (
            <div className="space-y-3">
              <Label className="text-base font-medium">How did the delivery go?</Label>
              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="outline"
                  className="h-20 flex-col gap-2 border-green-200 hover:bg-green-50"
                  onClick={() => setCompletionType('completed')}
                >
                  <CheckCircle className="w-6 h-6 text-green-600" />
                  <span>Delivered Successfully</span>
                </Button>
                <Button
                  variant="outline"
                  className="h-20 flex-col gap-2 border-red-200 hover:bg-red-50"
                  onClick={() => setCompletionType('failed')}
                >
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                  <span>Delivery Failed</span>
                </Button>
              </div>
            </div>
          )}

          {/* Successful Delivery Form */}
          {completionType === 'completed' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Successful Delivery
                </Badge>
                <Button variant="ghost" size="sm" onClick={() => setCompletionType(null)}>
                  Change
                </Button>
              </div>

              {/* Customer Name */}
              <div className="space-y-2">
                <Label htmlFor="customerName">Received by (Full Name) *</Label>
                <Input
                  id="customerName"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter customer's full name"
                />
              </div>

              {/* Photo Capture */}
              <div className="space-y-2">
                <Label>Delivery Photos * (at least 1 required)</Label>
                <div className="space-y-2">
                  <Button
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full"
                  >
                    <Camera className="w-4 h-4 mr-2" />
                    Take Photo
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
                            alt={`Delivery photo ${index + 1}`}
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
              </div>

              {/* Signature Capture */}
              <div className="space-y-2">
                <Label>Customer Signature *</Label>
                <div className="border rounded-lg p-2 bg-white">
                  <SignatureCanvas
                    ref={signatureRef}
                    canvasProps={{
                      width: 280,
                      height: 120,
                      className: 'signature-canvas border rounded'
                    }}
                    backgroundColor="white"
                  />
                  <div className="flex justify-between mt-2">
                    <span className="text-xs text-muted-foreground">
                      Sign above with finger or stylus
                    </span>
                    <Button variant="ghost" size="sm" onClick={clearSignature}>
                      Clear
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Failed Delivery Form */}
          {completionType === 'failed' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                  <AlertTriangle className="w-3 h-3 mr-1" />
                  Delivery Failed
                </Badge>
                <Button variant="ghost" size="sm" onClick={() => setCompletionType(null)}>
                  Change
                </Button>
              </div>

              <div className="space-y-2">
                <Label htmlFor="failureReason">Reason for failure *</Label>
                <Textarea
                  id="failureReason"
                  value={failureReason}
                  onChange={(e) => setFailureReason(e.target.value)}
                  placeholder="e.g., Customer not available, wrong address, refused delivery..."
                  rows={3}
                />
              </div>

              {/* Optional photo for failed delivery */}
              <div className="space-y-2">
                <Label>Photos (optional)</Label>
                <Button
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full"
                >
                  <Camera className="w-4 h-4 mr-2" />
                  Take Photo
                </Button>
                
                {photos.length > 0 && (
                  <div className="grid grid-cols-2 gap-2">
                    {photos.map((photo, index) => (
                      <div key={index} className="relative">
                        <img
                          src={photo}
                          alt={`Photo ${index + 1}`}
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
            </div>
          )}

          {/* Additional Notes */}
          {completionType && (
            <div className="space-y-2">
              <Label htmlFor="notes">Additional Notes (optional)</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any additional comments about the delivery..."
                rows={2}
              />
            </div>
          )}

          {/* Action Buttons */}
          {completionType && (
            <div className="flex gap-2 pt-4">
              <Button variant="outline" onClick={handleClose} className="flex-1">
                Cancel
              </Button>
              <Button 
                onClick={handleSubmit} 
                disabled={isSubmitting}
                className={`flex-1 ${
                  completionType === 'completed' 
                    ? 'bg-green-600 hover:bg-green-700' 
                    : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                {isSubmitting ? 'Submitting...' : 'Complete Delivery'}
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DeliveryCompletionModal;