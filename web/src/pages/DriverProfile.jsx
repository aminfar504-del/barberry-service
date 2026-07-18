import React, { useState, useEffect } from 'react';
import { driversAPI, paymentsAPI } from '../services/api';
import { toast } from 'react-toastify';
import '../styles/driver-profile.css';

function DriverProfile() {
  const [vehicles, setVehicles] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    vehicle_type: 'nissan',
    plate_number: '',
    capacity_kg: '',
    license_plate: '',
    license_number: '',
    certificate_expiry: '',
    license_expiry: '',
  });
  const [loading, setLoading] = useState(false);
  const [licenseImage, setLicenseImage] = useState(null);
  const [certificateImage, setCertificateImage] = useState(null);
  const user = JSON.parse(localStorage.getItem('user'));

  useEffect(() => {
    fetchVehicles();
  }, []);

  const fetchVehicles = async () => {
    try {
      const response = await driversAPI.getVehicles();
      setVehicles(response.data);
    } catch (error) {
      toast.error('خطا در بارگیری خودروها');
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleFileChange = (e) => {
    if (e.target.name === 'license_image') {
      setLicenseImage(e.target.files[0]);
    } else if (e.target.name === 'certificate_image') {
      setCertificateImage(e.target.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await driversAPI.registerVehicle(formData);
      toast.success('خودرو ثبت شد');
      setFormData({
        vehicle_type: 'nissan',
        plate_number: '',
        capacity_kg: '',
        license_plate: '',
        license_number: '',
        certificate_expiry: '',
        license_expiry: '',
      });
      setLicenseImage(null);
      setCertificateImage(null);
      setShowForm(false);
      fetchVehicles();
    } catch (error) {
      toast.error(error.response?.data?.error || 'خطا در ثبت خودرو');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="driver-profile-container">
      <h1>پروفایل راننده - {user?.name}</h1>

      <div className="vehicles-section">
        <h2>خودروهای من</h2>
        <button 
          className="btn-add-vehicle"
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? 'لغو' : '+ افزودن خودرو'}
        </button>

        {showForm && (
          <form className="vehicle-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label>نوع خودرو</label>
              <select name="vehicle_type" value={formData.vehicle_type} onChange={handleChange}>
                <option value="nissan">نیسان</option>
                <option value="truck">کامیون</option>
                <option value="semi_truck">نیمه‌تریلی</option>
              </select>
            </div>

            <div className="form-group">
              <label>پلاک خودرو</label>
              <input
                type="text"
                name="plate_number"
                placeholder="مثال: 12-K123-45"
                value={formData.plate_number}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>پلاک دولتی</label>
              <input
                type="text"
                name="license_plate"
                placeholder="مثال: ایران 12K123"
                value={formData.license_plate}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>شماره گواهی نامه</label>
              <input
                type="text"
                name="license_number"
                placeholder="شماره گواهی نامه"
                value={formData.license_number}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>ظرفیت (کیلوگرم)</label>
              <input
                type="number"
                name="capacity_kg"
                placeholder="مثال: 5000"
                value={formData.capacity_kg}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>تاریخ انقضای گواهی نامه</label>
              <input
                type="date"
                name="license_expiry"
                value={formData.license_expiry}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>تاریخ انقضای گواهی خودرو</label>
              <input
                type="date"
                name="certificate_expiry"
                value={formData.certificate_expiry}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>تصویر گواهی نامه</label>
              <input
                type="file"
                name="license_image"
                accept="image/*,application/pdf"
                onChange={handleFileChange}
              />
            </div>

            <div className="form-group">
              <label>تصویر گواهی خودرو</label>
              <input
                type="file"
                name="certificate_image"
                accept="image/*,application/pdf"
                onChange={handleFileChange}
              />
            </div>

            <button type="submit" disabled={loading}>
              {loading ? 'در حال ثبت...' : 'ثبت خودرو'}
            </button>
          </form>
        )}

        {vehicles.length === 0 ? (
          <p>هیچ خودروی ثبت شده ندارید</p>
        ) : (
          <div className="vehicles-grid">
            {vehicles.map((vehicle) => (
              <div key={vehicle.id} className="vehicle-card">
                <h3>{vehicle.vehicle_type}</h3>
                <p><strong>پلاک:</strong> {vehicle.plate_number}</p>
                <p><strong>پلاک دولتی:</strong> {vehicle.license_plate}</p>
                <p><strong>شماره گواهی:</strong> {vehicle.license_number}</p>
                <p><strong>ظرفیت:</strong> {vehicle.capacity_kg} کیلوگرم</p>
                <p><strong>وضعیت:</strong> {vehicle.is_available ? 'دستیاب' : 'درحال استفاده'}</p>
                <p><strong>تایید:</strong> {vehicle.is_verified ? '✅ تایید شده' : '❌ در انتظار تایید'}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default DriverProfile;
