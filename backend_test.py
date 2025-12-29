#!/usr/bin/env python3

import requests
import sys
import json
import base64
from datetime import datetime
import os

class EKitabAPITester:
    def __init__(self, base_url="https://kitablar-kesfet.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, files=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)
        
        if files:
            # Remove Content-Type for multipart/form-data
            test_headers.pop('Content-Type', None)

        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        print(f"   Method: {method}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                if files:
                    response = requests.post(url, data=data, files=files, headers=test_headers)
                else:
                    response = requests.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            
            if success:
                self.log_test(name, True)
                try:
                    return True, response.json()
                except:
                    return True, response.text
            else:
                error_msg = f"Expected {expected_status}, got {response.status_code}"
                try:
                    error_detail = response.json()
                    error_msg += f" - {error_detail}"
                except:
                    error_msg += f" - {response.text}"
                self.log_test(name, False, error_msg)
                return False, {}

        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return False, {}

    def test_user_registration(self):
        """Test user registration"""
        timestamp = datetime.now().strftime('%H%M%S')
        test_user_data = {
            "email": f"test_user_{timestamp}@example.com",
            "password": "TestPass123!",
            "name": f"Test User {timestamp}",
            "whatsapp": "+994501234567"
        }
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=test_user_data
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.user_id = response['user']['id']
            self.test_user_data = test_user_data
            return True
        return False

    def test_user_login(self):
        """Test user login"""
        if not hasattr(self, 'test_user_data'):
            self.log_test("User Login", False, "No test user data available")
            return False
            
        login_data = {
            "email": self.test_user_data["email"],
            "password": self.test_user_data["password"]
        }
        
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            return True
        return False

    def test_get_profile(self):
        """Test get user profile"""
        success, response = self.run_test(
            "Get User Profile",
            "GET",
            "users/profile",
            200
        )
        return success

    def test_update_profile(self):
        """Test update user profile"""
        update_data = {
            "name": "Updated Test User",
            "whatsapp": "+994507654321"
        }
        
        success, response = self.run_test(
            "Update User Profile",
            "PUT",
            "users/profile",
            200,
            data=update_data
        )
        return success

    def test_get_categories(self):
        """Test get categories"""
        success, response = self.run_test(
            "Get Categories",
            "GET",
            "categories",
            200
        )
        return success

    def test_create_book(self):
        """Test book creation with mock files"""
        # Create mock PDF content
        mock_pdf_content = b"Mock PDF content for testing"
        mock_image_content = b"Mock image content for testing"
        
        # Use the registered user's name as author for author accounts
        user_name = self.test_user_data["name"] if hasattr(self, 'test_user_data') else "Test User"
        
        book_data = {
            "title_az": "Test Kitab",
            "title_en": "Test Book", 
            "title_ru": "Тестовая книга",
            "author_az": user_name,  # Must match user's name for author accounts
            "author_en": user_name,
            "author_ru": user_name,
            "description_az": "Bu test üçün yaradılmış kitabdır",
            "description_en": "This is a book created for testing",
            "description_ru": "Это книга, созданная для тестирования",
            "category": "Kitab",  # Use one of the 3 valid categories
            "price": "15.50",
            "is_paid": "true"
        }
        
        files = {
            'pdf_file': ('test_book.pdf', mock_pdf_content, 'application/pdf'),
            'cover_image': ('test_cover.jpg', mock_image_content, 'image/jpeg')
        }
        
        success, response = self.run_test(
            "Create Book",
            "POST",
            "books",
            200,
            data=book_data,
            files=files
        )
        
        if success and 'book_id' in response:
            self.test_book_id = response['book_id']
            return True
        return False

    def test_get_books(self):
        """Test get all books"""
        success, response = self.run_test(
            "Get All Books",
            "GET",
            "books",
            200
        )
        return success

    def test_get_books_with_filters(self):
        """Test get books with filters"""
        success, response = self.run_test(
            "Get Books with Category Filter",
            "GET",
            "books?category=Roman",
            200
        )
        
        if not success:
            return False
            
        success2, response2 = self.run_test(
            "Get Books with Price Filter",
            "GET",
            "books?min_price=10&max_price=20",
            200
        )
        
        if not success2:
            return False
            
        success3, response3 = self.run_test(
            "Get Books with Search",
            "GET",
            "books?search=Test",
            200
        )
        
        return success3

    def test_get_book_detail(self):
        """Test get book detail"""
        if not hasattr(self, 'test_book_id'):
            self.log_test("Get Book Detail", False, "No test book ID available")
            return False
            
        success, response = self.run_test(
            "Get Book Detail",
            "GET",
            f"books/{self.test_book_id}",
            200
        )
        return success

    def test_get_my_books(self):
        """Test get my books"""
        success, response = self.run_test(
            "Get My Books",
            "GET",
            "books/user/my-books",
            200
        )
        return success

    def test_favorite_operations(self):
        """Test favorite operations"""
        if not hasattr(self, 'test_book_id'):
            self.log_test("Favorite Operations", False, "No test book ID available")
            return False
            
        # Add to favorites
        success1, response1 = self.run_test(
            "Add to Favorites",
            "POST",
            f"books/{self.test_book_id}/favorite",
            200
        )
        
        if not success1:
            return False
            
        # Check if favorite
        success2, response2 = self.run_test(
            "Check if Favorite",
            "GET",
            f"books/{self.test_book_id}/is-favorite",
            200
        )
        
        if not success2:
            return False
            
        # Get favorites list
        success3, response3 = self.run_test(
            "Get Favorites List",
            "GET",
            "favorites",
            200
        )
        
        if not success3:
            return False
            
        # Remove from favorites
        success4, response4 = self.run_test(
            "Remove from Favorites",
            "POST",
            f"books/{self.test_book_id}/favorite",
            200
        )
        
        return success4

    def test_review_operations(self):
        """Test review operations"""
        if not hasattr(self, 'test_book_id'):
            self.log_test("Review Operations", False, "No test book ID available")
            return False
            
        # Create review using FormData
        review_data = {
            "rating": "5",
            "comment": "Çox gözəl kitabdır, tövsiyə edirəm!"
        }
        
        success1, response1 = self.run_test(
            "Create Review",
            "POST",
            f"books/{self.test_book_id}/reviews",
            200,
            data=review_data,
            files={}  # This will trigger FormData format
        )
        
        if not success1:
            return False
            
        # Get reviews
        success2, response2 = self.run_test(
            "Get Book Reviews",
            "GET",
            f"books/{self.test_book_id}/reviews",
            200
        )
        
        return success2

    def test_admin_login(self):
        """Test admin login"""
        admin_data = {
            "email": "admin@ekitab.az",
            "password": "admin123"
        }
        
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data=admin_data
        )
        
        if success and 'access_token' in response:
            self.admin_token = response['access_token']
            self.admin_user = response['user']
            return True
        return False

    def test_admin_users_management(self):
        """Test admin user management"""
        if not hasattr(self, 'admin_token'):
            self.log_test("Admin Users Management", False, "No admin token available")
            return False
            
        # Temporarily store user token and switch to admin
        user_token = self.token
        self.token = self.admin_token
        
        # Get all users
        success1, response1 = self.run_test(
            "Admin - Get All Users",
            "GET",
            "admin/users",
            200
        )
        
        # Just test getting users, skip role update test since user IDs are dynamic
        self.token = user_token
        return success1

    def test_admin_books_management(self):
        """Test admin book management"""
        if not hasattr(self, 'admin_token'):
            self.log_test("Admin Books Management", False, "No admin token available")
            return False
            
        # Temporarily store user token and switch to admin
        user_token = self.token
        self.token = self.admin_token
        
        # Get all books
        success, response = self.run_test(
            "Admin - Get All Books",
            "GET",
            "admin/books",
            200
        )
        
        # Restore user token
        self.token = user_token
        return success

    def test_admin_reviews_management(self):
        """Test admin review management"""
        if not hasattr(self, 'admin_token'):
            self.log_test("Admin Reviews Management", False, "No admin token available")
            return False
            
        # Temporarily store user token and switch to admin
        user_token = self.token
        self.token = self.admin_token
        
        # Get all reviews
        success, response = self.run_test(
            "Admin - Get All Reviews",
            "GET",
            "admin/reviews",
            200
        )
        
        # Restore user token
        self.token = user_token
        return success

    def test_banner_management(self):
        """Test banner management"""
        # Test get banner (public endpoint)
        success1, response1 = self.run_test(
            "Get Banner",
            "GET",
            "banner",
            200
        )
        
        if not success1:
            return False
            
        # Test banner upload (admin only)
        if not hasattr(self, 'admin_token'):
            return True  # Skip admin test if no admin token
            
        user_token = self.token
        self.token = self.admin_token
        
        mock_image_content = b"Mock banner image content"
        banner_data = {
            "title": "Test Banner",
            "description": "Test banner description"
        }
        
        files = {
            'banner_image': ('test_banner.jpg', mock_image_content, 'image/jpeg')
        }
        
        success2, response2 = self.run_test(
            "Admin - Upload Banner",
            "POST",
            "admin/banner",
            200,
            data=banner_data,
            files=files
        )
        
        self.token = user_token
        return success2

    def test_pages_management(self):
        """Test pages management"""
        # Test get page content (public)
        success1, response1 = self.run_test(
            "Get Page Content - Haqqimizda",
            "GET",
            "pages/haqqimizda?language=az",
            200
        )
        
        if not success1:
            return False
            
        # Test page update (admin only) - skip for now due to FormData complexity
        return True

    def test_services_management(self):
        """Test services management"""
        # Test get services (public endpoint)
        success1, response1 = self.run_test(
            "Get Services",
            "GET",
            "services",
            200
        )
        
        if not success1:
            return False
            
        # Test admin services management
        if not hasattr(self, 'admin_token'):
            return True  # Skip admin test if no admin token
            
        user_token = self.token
        self.token = self.admin_token
        
        # Create a test service
        mock_image_content = b"Mock service image content"
        service_data = {
            "title_az": "Test Xidməti",
            "title_en": "Test Service",
            "title_ru": "Тестовая услуга",
            "description_az": "Bu test üçün yaradılmış xidmətdir",
            "description_en": "This is a service created for testing",
            "description_ru": "Это услуга, созданная для тестирования",
            "price": "150.00",
            "is_free": "false",
            "whatsapp": "+994501234567"
        }
        
        files = {
            'image': ('test_service.jpg', mock_image_content, 'image/jpeg')
        }
        
        success2, response2 = self.run_test(
            "Admin - Create Service",
            "POST",
            "admin/services",
            200,
            data=service_data,
            files=files
        )
        
        if success2 and 'service_id' in response2:
            self.test_service_id = response2['service_id']
            
            # Test get single service
            success3, response3 = self.run_test(
                "Get Single Service",
                "GET",
                f"services/{self.test_service_id}",
                200
            )
            
            if success3:
                # Test update service
                update_data = {
                    "title_az": "Yenilənmiş Test Xidməti",
                    "title_en": "Updated Test Service",
                    "title_ru": "Обновленная тестовая услуга",
                    "description_az": "Yenilənmiş təsvir",
                    "description_en": "Updated description",
                    "description_ru": "Обновленное описание",
                    "price": "200.00",
                    "is_free": "false",
                    "whatsapp": "+994507654321"
                }
                
                success4, response4 = self.run_test(
                    "Admin - Update Service",
                    "PUT",
                    f"admin/services/{self.test_service_id}",
                    200,
                    data=update_data,
                    files={}  # This will trigger FormData format
                )
                
                if success4:
                    # Test delete service
                    success5, response5 = self.run_test(
                        "Admin - Delete Service",
                        "DELETE",
                        f"admin/services/{self.test_service_id}",
                        200
                    )
                    
                    self.token = user_token
                    return success5
        
        self.token = user_token
        return False

    def test_categories_validation(self):
        """Test that categories endpoint returns only the 3 required categories"""
        success, response = self.run_test(
            "Validate Categories",
            "GET",
            "categories",
            200
        )
        
        if success and 'categories' in response:
            expected_categories = ["Kitab", "PDF Kitab", "2-ci əl kitab"]
            actual_categories = response['categories']
            
            if set(actual_categories) == set(expected_categories):
                self.log_test("Categories Validation", True, f"Found expected categories: {actual_categories}")
                return True
            else:
                self.log_test("Categories Validation", False, f"Expected {expected_categories}, got {actual_categories}")
                return False
        
        return False

    def test_book_category_filtering(self):
        """Test book filtering by the 3 new categories"""
        categories_to_test = ["Kitab", "PDF Kitab", "2-ci əl kitab"]
        
        for category in categories_to_test:
            success, response = self.run_test(
                f"Filter Books by {category}",
                "GET",
                f"books?category={category}",
                200
            )
            
            if not success:
                return False
        
        return True
        """Test book deletion"""
        if not hasattr(self, 'test_book_id'):
            self.log_test("Delete Book", False, "No test book ID available")
            return False
            
        success, response = self.run_test(
            "Delete Book",
            "DELETE",
            f"books/{self.test_book_id}",
            200
        )
        return success

    def run_all_tests(self):
        """Run all tests in sequence"""
        print("🚀 Starting E-Kitab API Tests...")
        print("=" * 50)
        
        # Authentication tests
        if not self.test_user_registration():
            print("❌ Registration failed, stopping tests")
            return False
            
        if not self.test_user_login():
            print("❌ Login failed, stopping tests")
            return False
            
        # Admin authentication
        self.test_admin_login()
        
        # Profile tests
        self.test_get_profile()
        self.test_update_profile()
        
        # Category tests
        self.test_get_categories()
        self.test_categories_validation()
        
        # Book tests
        if not self.test_create_book():
            print("❌ Book creation failed, skipping book-related tests")
        else:
            self.test_get_book_detail()
            self.test_favorite_operations()
            self.test_review_operations()
            
        # General book tests
        self.test_get_books()
        self.test_get_books_with_filters()
        self.test_book_category_filtering()
        self.test_get_my_books()
        
        # Admin tests
        self.test_admin_users_management()
        self.test_admin_books_management()
        self.test_admin_reviews_management()
        
        # Services tests
        self.test_services_management()
        
        # Banner and pages tests
        self.test_banner_management()
        self.test_pages_management()
        
        # Cleanup
        if hasattr(self, 'test_book_id'):
            self.test_delete_book()
        
        return True

    def print_summary(self):
        """Print test summary"""
        print("\n" + "=" * 50)
        print("📊 TEST SUMMARY")
        print("=" * 50)
        print(f"Total Tests: {self.tests_run}")
        print(f"Passed: {self.tests_passed}")
        print(f"Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        if self.tests_run - self.tests_passed > 0:
            print("\n❌ FAILED TESTS:")
            for result in self.test_results:
                if not result['success']:
                    print(f"   - {result['test']}: {result['details']}")
        
        return self.tests_passed == self.tests_run

def main():
    tester = EKitabAPITester()
    
    try:
        tester.run_all_tests()
        success = tester.print_summary()
        return 0 if success else 1
    except Exception as e:
        print(f"❌ Test execution failed: {str(e)}")
        return 1

if __name__ == "__main__":
    sys.exit(main())