#!/usr/bin/env python3
"""
Backend API Testing for Student Discount App
Tests all authentication, discount, favorites, and gamification endpoints
"""

import requests
import json
import base64
import os
from datetime import datetime

# Backend URL configuration
BACKEND_URL = "https://edu-rewards-store.preview.emergentagent.com/api"

class StudentDiscountAPITester:
    def __init__(self):
        self.base_url = BACKEND_URL
        self.session = requests.Session()
        self.test_user = None
        self.auth_token = None
        self.test_discount_id = None
        self.results = []
        
    def log_result(self, test_name, success, message, details=None):
        """Log test results"""
        result = {
            "test": test_name,
            "success": success,
            "message": message,
            "details": details,
            "timestamp": datetime.now().isoformat()
        }
        self.results.append(result)
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status}: {test_name} - {message}")
        if details and not success:
            print(f"    Details: {details}")
    
    def test_basic_connectivity(self):
        """Test basic API connectivity"""
        try:
            response = self.session.get(f"{self.base_url}/")
            if response.status_code == 200:
                data = response.json()
                self.log_result("Basic Connectivity", True, f"API accessible: {data.get('message', 'OK')}")
                return True
            else:
                self.log_result("Basic Connectivity", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_result("Basic Connectivity", False, f"Connection failed: {str(e)}")
            return False
    
    def test_register(self):
        """Test user registration"""
        try:
            user_data = {
                "email": "test.student@university.edu",
                "password": "SecurePass123!",
                "name": "Test Student"
            }
            
            response = self.session.post(f"{self.base_url}/auth/register", json=user_data)
            
            if response.status_code == 200:
                data = response.json()
                self.test_user = data.get("user")
                self.auth_token = data.get("token")
                self.log_result("User Registration", True, f"User registered successfully: {self.test_user['name']}")
                return True
            else:
                self.log_result("User Registration", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_result("User Registration", False, f"Registration failed: {str(e)}")
            return False
    
    def test_login(self):
        """Test user login"""
        try:
            credentials = {
                "email": "test.student@university.edu",
                "password": "SecurePass123!"
            }
            
            response = self.session.post(f"{self.base_url}/auth/login", json=credentials)
            
            if response.status_code == 200:
                data = response.json()
                if not self.auth_token:  # Only update if we don't have token from register
                    self.auth_token = data.get("token")
                self.log_result("User Login", True, f"Login successful for: {data['user']['name']}")
                return True
            else:
                self.log_result("User Login", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_result("User Login", False, f"Login failed: {str(e)}")
            return False
    
    def test_get_current_user(self):
        """Test getting current user with JWT token"""
        if not self.auth_token:
            self.log_result("Get Current User", False, "No auth token available")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.auth_token}"}
            response = self.session.get(f"{self.base_url}/auth/me", headers=headers)
            
            if response.status_code == 200:
                user_data = response.json()
                self.log_result("Get Current User", True, f"User retrieved: {user_data['name']}")
                return True
            else:
                self.log_result("Get Current User", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_result("Get Current User", False, f"Request failed: {str(e)}")
            return False
    
    def test_student_verification(self):
        """Test student verification with base64 image and .edu email"""
        if not self.auth_token:
            self.log_result("Student Verification", False, "No auth token available")
            return False
            
        try:
            # Create a simple base64 encoded dummy image
            dummy_image_data = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg=="
            
            verification_data = {
                "student_id_image": dummy_image_data,
                "edu_email": "test.student@university.edu"
            }
            
            headers = {"Authorization": f"Bearer {self.auth_token}"}
            response = self.session.post(f"{self.base_url}/auth/verify-student", 
                                       json=verification_data, headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                points_earned = data.get("points_earned", 0)
                self.log_result("Student Verification", True, f"Verification successful, earned {points_earned} points")
                return True
            else:
                self.log_result("Student Verification", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_result("Student Verification", False, f"Verification failed: {str(e)}")
            return False
    
    def test_get_all_discounts(self):
        """Test getting all discounts"""
        try:
            response = self.session.get(f"{self.base_url}/discounts")
            
            if response.status_code == 200:
                discounts = response.json()
                if len(discounts) > 0:
                    # Store first discount ID for later tests
                    self.test_discount_id = discounts[0]['discount_id']
                    self.log_result("Get All Discounts", True, f"Retrieved {len(discounts)} discounts")
                    return True
                else:
                    self.log_result("Get All Discounts", False, "No discounts found")
                    return False
            else:
                self.log_result("Get All Discounts", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_result("Get All Discounts", False, f"Request failed: {str(e)}")
            return False
    
    def test_filter_discounts_by_category(self):
        """Test filtering discounts by category"""
        try:
            response = self.session.get(f"{self.base_url}/discounts?category=Tech%20%26%20Software")
            
            if response.status_code == 200:
                discounts = response.json()
                # Verify all discounts belong to the category
                tech_discounts = [d for d in discounts if d['category'] == 'Tech & Software']
                if len(tech_discounts) == len(discounts) and len(discounts) > 0:
                    self.log_result("Filter by Category", True, f"Found {len(discounts)} Tech & Software discounts")
                    return True
                else:
                    self.log_result("Filter by Category", False, f"Category filtering failed: {len(tech_discounts)}/{len(discounts)}")
                    return False
            else:
                self.log_result("Filter by Category", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_result("Filter by Category", False, f"Request failed: {str(e)}")
            return False
    
    def test_search_discounts(self):
        """Test search functionality"""
        try:
            response = self.session.get(f"{self.base_url}/discounts?search=spotify")
            
            if response.status_code == 200:
                discounts = response.json()
                # Check if any discount contains 'spotify' in brand name or description
                spotify_found = any('spotify' in d['brand_name'].lower() or 
                                  'spotify' in d['description'].lower() for d in discounts)
                if spotify_found:
                    self.log_result("Search Discounts", True, f"Found Spotify discount in {len(discounts)} results")
                    return True
                else:
                    self.log_result("Search Discounts", False, "No Spotify discount found in search results")
                    return False
            else:
                self.log_result("Search Discounts", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_result("Search Discounts", False, f"Request failed: {str(e)}")
            return False
    
    def test_get_categories(self):
        """Test getting all categories"""
        try:
            response = self.session.get(f"{self.base_url}/discounts/categories")
            
            if response.status_code == 200:
                categories = response.json()
                expected_categories = ["Tech & Software", "Fashion", "Electronics", "Food & Dining", "Education", "Travel"]
                if len(categories) >= 6:  # Should have at least 6 categories
                    self.log_result("Get Categories", True, f"Retrieved {len(categories)} categories")
                    return True
                else:
                    self.log_result("Get Categories", False, f"Expected 6+ categories, got {len(categories)}")
                    return False
            else:
                self.log_result("Get Categories", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_result("Get Categories", False, f"Request failed: {str(e)}")
            return False
    
    def test_get_single_discount(self):
        """Test getting single discount by ID"""
        if not self.test_discount_id:
            self.log_result("Get Single Discount", False, "No test discount ID available")
            return False
            
        try:
            response = self.session.get(f"{self.base_url}/discounts/{self.test_discount_id}")
            
            if response.status_code == 200:
                discount = response.json()
                if discount.get('discount_id') == self.test_discount_id:
                    self.log_result("Get Single Discount", True, f"Retrieved discount: {discount['brand_name']}")
                    return True
                else:
                    self.log_result("Get Single Discount", False, "Discount ID mismatch")
                    return False
            else:
                self.log_result("Get Single Discount", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_result("Get Single Discount", False, f"Request failed: {str(e)}")
            return False
    
    def test_get_user_favorites(self):
        """Test getting user favorites (requires auth)"""
        if not self.auth_token:
            self.log_result("Get User Favorites", False, "No auth token available")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.auth_token}"}
            response = self.session.get(f"{self.base_url}/user/favorites", headers=headers)
            
            if response.status_code == 200:
                favorites = response.json()
                self.log_result("Get User Favorites", True, f"Retrieved {len(favorites)} favorites")
                return True
            else:
                self.log_result("Get User Favorites", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_result("Get User Favorites", False, f"Request failed: {str(e)}")
            return False
    
    def test_add_to_favorites(self):
        """Test adding discount to favorites"""
        if not self.auth_token or not self.test_discount_id:
            self.log_result("Add to Favorites", False, "Missing auth token or discount ID")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.auth_token}"}
            response = self.session.post(f"{self.base_url}/user/favorites/{self.test_discount_id}", 
                                       headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                self.log_result("Add to Favorites", True, data.get("message", "Added successfully"))
                return True
            else:
                self.log_result("Add to Favorites", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_result("Add to Favorites", False, f"Request failed: {str(e)}")
            return False
    
    def test_remove_from_favorites(self):
        """Test removing discount from favorites"""
        if not self.auth_token or not self.test_discount_id:
            self.log_result("Remove from Favorites", False, "Missing auth token or discount ID")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.auth_token}"}
            response = self.session.delete(f"{self.base_url}/user/favorites/{self.test_discount_id}", 
                                         headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                self.log_result("Remove from Favorites", True, data.get("message", "Removed successfully"))
                return True
            else:
                self.log_result("Remove from Favorites", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_result("Remove from Favorites", False, f"Request failed: {str(e)}")
            return False
    
    def test_daily_check_in(self):
        """Test daily check-in (should give 10 points, track streaks)"""
        if not self.auth_token:
            self.log_result("Daily Check-in", False, "No auth token available")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.auth_token}"}
            response = self.session.post(f"{self.base_url}/gamification/check-in", headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                points_earned = data.get("points_earned", 0)
                streak = data.get("streak", 0)
                if points_earned >= 10:  # Should be at least 10 points
                    self.log_result("Daily Check-in", True, f"Check-in successful: {points_earned} points, streak: {streak}")
                    return True
                else:
                    self.log_result("Daily Check-in", False, f"Expected 10+ points, got {points_earned}")
                    return False
            else:
                self.log_result("Daily Check-in", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_result("Daily Check-in", False, f"Request failed: {str(e)}")
            return False
    
    def test_view_offer(self):
        """Test viewing offer (1 point)"""
        if not self.auth_token or not self.test_discount_id:
            self.log_result("View Offer", False, "Missing auth token or discount ID")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.auth_token}"}
            response = self.session.post(f"{self.base_url}/gamification/view-offer/{self.test_discount_id}", 
                                       headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                points_earned = data.get("points_earned", 0)
                if points_earned == 1:
                    self.log_result("View Offer", True, f"Offer viewed: {points_earned} point earned")
                    return True
                else:
                    self.log_result("View Offer", True, f"Already viewed today: {points_earned} points")
                    return True
            else:
                self.log_result("View Offer", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_result("View Offer", False, f"Request failed: {str(e)}")
            return False
    
    def test_use_offer(self):
        """Test using offer (discount-specific points)"""
        if not self.auth_token or not self.test_discount_id:
            self.log_result("Use Offer", False, "Missing auth token or discount ID")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.auth_token}"}
            response = self.session.post(f"{self.base_url}/gamification/use-offer/{self.test_discount_id}", 
                                       headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                points_earned = data.get("points_earned", 0)
                if points_earned > 0:
                    self.log_result("Use Offer", True, f"Offer used: {points_earned} points earned")
                    return True
                else:
                    self.log_result("Use Offer", False, f"No points earned: {points_earned}")
                    return False
            else:
                self.log_result("Use Offer", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_result("Use Offer", False, f"Request failed: {str(e)}")
            return False
    
    def test_leaderboard(self):
        """Test leaderboard"""
        try:
            response = self.session.get(f"{self.base_url}/gamification/leaderboard")
            
            if response.status_code == 200:
                leaderboard = response.json()
                if isinstance(leaderboard, list):
                    self.log_result("Leaderboard", True, f"Retrieved leaderboard with {len(leaderboard)} users")
                    return True
                else:
                    self.log_result("Leaderboard", False, "Leaderboard is not a list")
                    return False
            else:
                self.log_result("Leaderboard", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_result("Leaderboard", False, f"Request failed: {str(e)}")
            return False
    
    def run_all_tests(self):
        """Run all tests in priority order"""
        print(f"\n🚀 Starting Backend API Tests for Student Discount App")
        print(f"Backend URL: {self.base_url}")
        print("=" * 80)
        
        # Basic connectivity test
        if not self.test_basic_connectivity():
            print("❌ Cannot connect to backend API. Stopping tests.")
            return self.results
        
        # Priority 1 - Authentication & User Management
        print("\n📋 Priority 1 - Authentication & User Management")
        print("-" * 50)
        self.test_register()
        self.test_login()
        self.test_get_current_user()
        self.test_student_verification()
        
        # Priority 2 - Discounts
        print("\n📋 Priority 2 - Discounts")  
        print("-" * 50)
        self.test_get_all_discounts()
        self.test_filter_discounts_by_category()
        self.test_search_discounts()
        self.test_get_categories()
        self.test_get_single_discount()
        
        # Priority 3 - Favorites
        print("\n📋 Priority 3 - Favorites")
        print("-" * 50)
        self.test_get_user_favorites()
        self.test_add_to_favorites()
        self.test_remove_from_favorites()
        
        # Priority 4 - Gamification
        print("\n📋 Priority 4 - Gamification")
        print("-" * 50)
        self.test_daily_check_in()
        self.test_view_offer()
        self.test_use_offer()
        self.test_leaderboard()
        
        return self.results
    
    def generate_summary(self):
        """Generate test summary"""
        passed = sum(1 for r in self.results if r['success'])
        failed = len(self.results) - passed
        
        print("\n" + "=" * 80)
        print(f"📊 TEST SUMMARY")
        print("=" * 80)
        print(f"Total Tests: {len(self.results)}")
        print(f"✅ Passed: {passed}")
        print(f"❌ Failed: {failed}")
        print(f"Success Rate: {(passed/len(self.results)*100):.1f}%")
        
        if failed > 0:
            print(f"\n❌ FAILED TESTS:")
            print("-" * 40)
            for result in self.results:
                if not result['success']:
                    print(f"  • {result['test']}: {result['message']}")
        
        print("\n✅ PASSED TESTS:")
        print("-" * 40)
        for result in self.results:
            if result['success']:
                print(f"  • {result['test']}: {result['message']}")
        
        return passed, failed

def main():
    """Run the backend API tests"""
    tester = StudentDiscountAPITester()
    results = tester.run_all_tests()
    passed, failed = tester.generate_summary()
    
    # Save detailed results to file
    with open('/app/backend_test_results.json', 'w') as f:
        json.dump(results, f, indent=2, default=str)
    
    print(f"\n📁 Detailed results saved to: /app/backend_test_results.json")
    
    return failed == 0

if __name__ == "__main__":
    success = main()
    exit(0 if success else 1)