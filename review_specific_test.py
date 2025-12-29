#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime

class ReviewBugTester:
    def __init__(self, base_url="https://kitablar-kesfet.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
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

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers)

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

    def test_admin_login(self):
        """Test admin login"""
        login_data = {
            "email": "admin@ekitab.az",
            "password": "admin123"
        }
        
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            return True
        return False

    def test_specific_book_detail(self, book_id="b89423f0-6d66-4ba4-9b00-182123b292a4"):
        """Test specific book detail that was having issues"""
        success, response = self.run_test(
            f"Get Book Detail (ID: {book_id})",
            "GET",
            f"books/{book_id}",
            200
        )
        
        if success:
            print(f"   Book Title: {response.get('title_az', 'N/A')}")
            print(f"   Reviews Count: {response.get('reviews_count', 0)}")
            print(f"   Average Rating: {response.get('avg_rating', 0)}")
        
        return success, response

    def test_book_reviews(self, book_id="b89423f0-6d66-4ba4-9b00-182123b292a4"):
        """Test getting reviews for specific book"""
        success, response = self.run_test(
            f"Get Book Reviews (ID: {book_id})",
            "GET",
            f"books/{book_id}/reviews",
            200
        )
        
        if success:
            reviews = response.get('reviews', [])
            print(f"   Found {len(reviews)} reviews")
            if reviews:
                print(f"   First review: {reviews[0].get('comment', 'N/A')[:50]}...")
            else:
                print("   No reviews found - this should show 'Heç bir rəy yoxdur' on frontend")
        
        return success, response

    def test_create_review(self, book_id="b89423f0-6d66-4ba4-9b00-182123b292a4"):
        """Test creating a review"""
        if not self.token:
            self.log_test("Create Review", False, "No authentication token")
            return False
            
        # Use form data as expected by the API
        url = f"{self.base_url}/api/books/{book_id}/reviews"
        headers = {'Authorization': f'Bearer {self.token}'}
        
        form_data = {
            "rating": 5,
            "comment": "Test rəyi - bu kitab çox gözəldir!"
        }
        
        print(f"\n🔍 Testing Create Review (ID: {book_id})...")
        print(f"   URL: {url}")
        
        try:
            response = requests.post(url, data=form_data, headers=headers)
            success = response.status_code == 200
            
            if success:
                self.log_test(f"Create Review (ID: {book_id})", True)
                return True, response.json()
            else:
                error_msg = f"Expected 200, got {response.status_code}"
                try:
                    error_detail = response.json()
                    error_msg += f" - {error_detail}"
                except:
                    error_msg += f" - {response.text}"
                self.log_test(f"Create Review (ID: {book_id})", False, error_msg)
                return False, {}
        except Exception as e:
            self.log_test(f"Create Review (ID: {book_id})", False, f"Exception: {str(e)}")
            return False, {}

    def test_route_accessibility(self):
        """Test that the book detail route is accessible"""
        # Test without /api prefix to simulate frontend routing
        book_id = "b89423f0-6d66-4ba4-9b00-182123b292a4"
        
        # This tests the actual route that frontend uses
        success, response = self.test_specific_book_detail(book_id)
        return success

    def run_review_tests(self):
        """Run all review-related tests"""
        print("🚀 Starting Review Bug Fix Tests...")
        print("=" * 60)
        
        # Test admin login
        if not self.test_admin_login():
            print("❌ Admin login failed, continuing with anonymous tests")
        
        # Test the specific book that was having issues
        book_success, book_data = self.test_specific_book_detail()
        
        if not book_success:
            print("❌ Cannot access book detail - this was the main bug!")
            return False
        
        # Test reviews endpoint
        reviews_success, reviews_data = self.test_book_reviews()
        
        if not reviews_success:
            print("❌ Cannot access reviews - reviews.map error likely still exists!")
            return False
        
        # Test review creation if logged in
        if self.token:
            self.test_create_review()
        
        return True

    def print_summary(self):
        """Print test summary"""
        print("\n" + "=" * 60)
        print("📊 REVIEW BUG FIX TEST SUMMARY")
        print("=" * 60)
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
    tester = ReviewBugTester()
    
    try:
        tester.run_review_tests()
        success = tester.print_summary()
        return 0 if success else 1
    except Exception as e:
        print(f"❌ Test execution failed: {str(e)}")
        return 1

if __name__ == "__main__":
    sys.exit(main())