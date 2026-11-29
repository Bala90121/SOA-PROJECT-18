import api from './api';

export const driverService = {
  async getAllDrivers() {
    const response = await api.get('/drivers');
    return response.data;
  },

  async getAvailableDrivers() {
    const response = await api.get('/drivers/available');
    return response.data;
  },

  async getDriverById(driverId) {
    const response = await api.get(`/drivers/${driverId}`);
    return response.data;
  },

  async findNearestDriver(latitude, longitude) {
    const response = await api.get(`/drivers/nearest?latitude=${latitude}&longitude=${longitude}`);
    return response.data;
  },

  async updateAvailability(driverId, isAvailable) {
    const response = await api.put(`/drivers/${driverId}/availability`, { availability: isAvailable });
    return response.data;
  },

  async updateLocation(driverId, latitude, longitude) {
    const response = await api.put(`/drivers/${driverId}/location`, { latitude, longitude });
    return response.data;
  },

  async updateStatus(driverId, status) {
    const response = await api.put(`/drivers/${driverId}/status`, { status });
    return response.data;
  },

  async updateProfile(driverId, profileData) {
    const response = await api.put(`/drivers/${driverId}/profile`, profileData);
    return response.data;
  },

  async createDriver(driverData) {
    const response = await api.post('/drivers', driverData);
    return response.data;
  },

  async deleteDriver(driverId) {
    try {
      const response = await api.delete(`/drivers/${driverId}`);
      return response.data;
    } catch (err) {
      // Graceful fallback to deactivating if endpoint not available
      return await api.put(`/drivers/${driverId}/status`, { status: 'OFFLINE' });
    }
  },

  async getInstanceInfo() {
    const response = await api.get('/drivers/instance-info');
    return {
      data: response.data,
      servedBy: response.headers['x-served-by'] || `driver-service:${response.data?.port || '8087'}`,
      port: response.headers['x-instance-port'] || response.data?.port || '8087'
    };
  }
};
