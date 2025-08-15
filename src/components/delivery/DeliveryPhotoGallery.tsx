import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Camera, 
  User, 
  Calendar, 
  CheckCircle, 
  AlertTriangle,
  Download,
  ZoomIn,
  X
} from 'lucide-react';

interface DeliveryCompletion {
  id: number;
  delivery_id: string;
  completion_type: 'completed' | 'failed';
  customer_name?: string;
  signature_path?: string;
  photo_paths: string[];
  notes?: string;
  failure_reason?: string;
  completed_by_name: string;
  created_at: string;
}

interface DeliveryPhotoGalleryProps {
  completion: DeliveryCompletion | null;
  isOpen: boolean;
  onClose: () => void;
}

const DeliveryPhotoGallery: React.FC<DeliveryPhotoGalleryProps> = ({
  completion,
  isOpen,
  onClose
}) => {
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [showSignature, setShowSignature] = useState(false);

  if (!completion) return null;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const downloadImage = (imageSrc: string, filename: string) => {
    const link = document.createElement('a');
    link.href = imageSrc;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Camera className="w-5 h-5" />
              Delivery Completion Details
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Completion Status */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center justify-between text-lg">
                  <span>Delivery {completion.delivery_id}</span>
                  <Badge 
                    variant="outline" 
                    className={
                      completion.completion_type === 'completed'
                        ? 'bg-green-50 text-green-700 border-green-200'
                        : 'bg-red-50 text-red-700 border-red-200'
                    }
                  >
                    {completion.completion_type === 'completed' ? (
                      <CheckCircle className="w-3 h-3 mr-1" />
                    ) : (
                      <AlertTriangle className="w-3 h-3 mr-1" />
                    )}
                    {completion.completion_type === 'completed' ? 'Delivered' : 'Failed'}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <User className="w-4 h-4 text-muted-foreground" />
                  <span>Completed by: {completion.completed_by_name}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="w-4 h-4 text-muted-foreground" />
                  <span>{formatDate(completion.created_at)}</span>
                </div>
                
                {completion.customer_name && (
                  <div className="text-sm">
                    <strong>Received by:</strong> {completion.customer_name}
                  </div>
                )}
                
                {completion.failure_reason && (
                  <div className="text-sm text-red-600">
                    <strong>Failure reason:</strong> {completion.failure_reason}
                  </div>
                )}
                
                {completion.notes && (
                  <div className="text-sm">
                    <strong>Notes:</strong> {completion.notes}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Customer Signature */}
            {completion.signature_path && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">Customer Signature</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div 
                      className="border rounded-lg p-2 bg-white cursor-pointer hover:bg-gray-50"
                      onClick={() => setShowSignature(true)}
                    >
                      <img
                        src={`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}${completion.signature_path}`}
                        alt="Customer signature"
                        className="w-full h-24 object-contain"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowSignature(true)}
                      >
                        <ZoomIn className="w-4 h-4 mr-2" />
                        View Full Size
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => downloadImage(
                          `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}${completion.signature_path}`,
                          `signature_${completion.delivery_id}.png`
                        )}
                      >
                        <Download className="w-4 h-4 mr-2" />
                        Download
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Delivery Photos */}
            {completion.photo_paths.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">
                    Delivery Photos ({completion.photo_paths.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-3">
                    {completion.photo_paths.map((photoPath, index) => (
                      <div key={index} className="space-y-2">
                        <div 
                          className="border rounded-lg p-1 bg-white cursor-pointer hover:bg-gray-50"
                          onClick={() => setSelectedPhoto(photoPath)}
                        >
                          <img
                            src={`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}${photoPath}`}
                            alt={`Delivery photo ${index + 1}`}
                            className="w-full h-32 object-cover rounded"
                          />
                        </div>
                        <div className="flex gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1 text-xs"
                            onClick={() => setSelectedPhoto(photoPath)}
                          >
                            <ZoomIn className="w-3 h-3 mr-1" />
                            View
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1 text-xs"
                            onClick={() => downloadImage(
                              `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}${photoPath}`,
                              `delivery_photo_${index + 1}_${completion.delivery_id}.jpg`
                            )}
                          >
                            <Download className="w-3 h-3 mr-1" />
                            Save
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {completion.photo_paths.length === 0 && !completion.signature_path && (
              <div className="text-center py-8 text-muted-foreground">
                <Camera className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No photos or signature captured</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Full Size Photo Modal */}
      {selectedPhoto && (
        <Dialog open={!!selectedPhoto} onOpenChange={() => setSelectedPhoto(null)}>
          <DialogContent className="max-w-4xl">
            <DialogHeader>
              <DialogTitle>Delivery Photo</DialogTitle>
            </DialogHeader>
            <div className="relative">
              <img
                src={`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}${selectedPhoto}`}
                alt="Delivery photo full size"
                className="w-full max-h-[70vh] object-contain"
              />
              <Button
                variant="outline"
                size="sm"
                className="absolute top-2 right-2"
                onClick={() => downloadImage(
                  `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}${selectedPhoto}`,
                  `delivery_photo_${completion.delivery_id}.jpg`
                )}
              >
                <Download className="w-4 h-4 mr-2" />
                Download
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Full Size Signature Modal */}
      {showSignature && completion.signature_path && (
        <Dialog open={showSignature} onOpenChange={() => setShowSignature(false)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Customer Signature</DialogTitle>
            </DialogHeader>
            <div className="relative">
              <div className="bg-white border rounded-lg p-4">
                <img
                  src={`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}${completion.signature_path}`}
                  alt="Customer signature full size"
                  className="w-full max-h-[50vh] object-contain"
                />
              </div>
              <div className="flex justify-between mt-4">
                <div className="text-sm text-muted-foreground">
                  Signed by: {completion.customer_name || 'Customer'}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => downloadImage(
                    `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}${completion.signature_path}`,
                    `signature_${completion.delivery_id}.png`
                  )}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
};

export default DeliveryPhotoGallery;