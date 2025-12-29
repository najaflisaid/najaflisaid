#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime

class ComprehensiveR2Tester:
    def __init__(self, base_url="https://kitablar-kesfet.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.r2_public_url = "https://pub-9e8ce1f67b0143da86abd4bd7dc5449d.r2.dev"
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

    def setup_user(self):
        """Create and login test user"""
        timestamp = datetime.now().strftime('%H%M%S')
        user_data = {
            "email": f"comprehensive_r2_test_{timestamp}@example.com",
            "password": "TestPass123!",
            "name": f"Comprehensive R2 Test User {timestamp}",
            "whatsapp": "+994501234567"
        }
        
        # Register user
        response = requests.post(f"{self.base_url}/api/auth/register", json=user_data)
        if response.status_code == 200:
            self.token = response.json()['access_token']
            self.user_data = user_data
            self.log_test("User Registration and Authentication", True)
            return True
        else:
            self.log_test("User Registration and Authentication", False, f"Registration failed: {response.status_code}")
            return False

    def test_r2_book_upload_integration(self):
        """Test complete book upload with R2 integration"""
        print(f"\n🔍 Testing Complete R2 Book Upload Integration...")
        
        # Create test files with realistic content
        mock_pdf_content = b"%PDF-1.4\n1 0 obj\n<<\n/Type /Catalog\n/Pages 2 0 R\n>>\nendobj\n2 0 obj\n<<\n/Type /Pages\n/Kids [3 0 R]\n/Count 1\n>>\nendobj\n3 0 obj\n<<\n/Type /Page\n/Parent 2 0 R\n/MediaBox [0 0 612 792]\n>>\nendobj\nxref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000074 00000 n \n0000000120 00000 n \ntrailer\n<<\n/Size 4\n/Root 1 0 R\n>>\nstartxref\n178\n%%EOF"
        
        # Create a simple image header (JPEG)
        mock_image_content = b'\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x01\x00H\x00H\x00\x00\xff\xdb\x00C\x00\x08\x06\x06\x07\x06\x05\x08\x07\x07\x07\t\t\x08\n\x0c\x14\r\x0c\x0b\x0b\x0c\x19\x12\x13\x0f\x14\x1d\x1a\x1f\x1e\x1d\x1a\x1c\x1c $.\' ",#\x1c\x1c(7),01444\x1f\'9=82<.342\xff\xc0\x00\x11\x08\x00\x01\x00\x01\x01\x01\x11\x00\x02\x11\x01\x03\x11\x01\xff\xc4\x00\x14\x00\x01\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x08\xff\xc4\x00\x14\x10\x01\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\xff\xda\x00\x0c\x03\x01\x00\x02\x11\x03\x11\x00\x3f\x00\xaa\xff\xd9'
        
        book_data = {
            "title": "Comprehensive R2 Test Kitab",
            "author": "R2 Integration Test Müəllif", 
            "description": "Bu kitab Cloudflare R2 inteqrasiyasının tam funksionallığını test etmək üçün yaradılmışdır. PDF və cover image faylları R2-də saxlanılır və public URL-lər vasitəsilə əlçatan olur.",
            "category": "Roman",
            "price": "29.99"
        }
        
        files = {
            'pdf_file': ('comprehensive_r2_test.pdf', mock_pdf_content, 'application/pdf'),
            'cover_image': ('comprehensive_r2_cover.jpg', mock_image_content, 'image/jpeg')
        }
        
        headers = {'Authorization': f'Bearer {self.token}'}
        
        try:
            response = requests.post(
                f"{self.base_url}/api/books", 
                data=book_data, 
                files=files, 
                headers=headers
            )
            
            if response.status_code == 200:
                book_response = response.json()
                self.test_book_id = book_response['id']
                
                # Verify R2 URLs are generated correctly
                pdf_url = book_response.get('pdf_file', '')
                cover_url = book_response.get('cover_image', '')
                
                if pdf_url.startswith(self.r2_public_url) and cover_url.startswith(self.r2_public_url):
                    self.log_test("R2 URL Generation", True, f"PDF: {pdf_url[:50]}..., Cover: {cover_url[:50]}...")
                    self.pdf_url = pdf_url
                    self.cover_url = cover_url
                    
                    # Test file accessibility
                    self.test_r2_file_accessibility()
                    
                    # Test book retrieval with R2 URLs
                    self.test_book_retrieval_with_r2()
                    
                    return True
                else:
                    self.log_test("R2 URL Generation", False, f"URLs don't use R2 domain. PDF: {pdf_url}, Cover: {cover_url}")
                    return False
            else:
                self.log_test("R2 Book Upload", False, f"Upload failed: {response.status_code} - {response.text}")
                return False
                
        except Exception as e:
            self.log_test("R2 Book Upload", False, f"Exception: {str(e)}")
            return False

    def test_r2_file_accessibility(self):
        """Test if R2 files are publicly accessible"""
        print(f"\n🔍 Testing R2 File Public Accessibility...")
        
        # Test PDF accessibility
        try:
            pdf_response = requests.get(self.pdf_url, timeout=10)
            if pdf_response.status_code == 200:
                self.log_test("R2 PDF File Accessibility", True, f"PDF accessible at {self.pdf_url}")
            else:
                self.log_test("R2 PDF File Accessibility", False, f"PDF not accessible: {pdf_response.status_code}")
        except Exception as e:
            self.log_test("R2 PDF File Accessibility", False, f"PDF access error: {str(e)}")
        
        # Test Cover Image accessibility
        try:
            cover_response = requests.get(self.cover_url, timeout=10)
            if cover_response.status_code == 200:
                self.log_test("R2 Cover Image Accessibility", True, f"Cover accessible at {self.cover_url}")
            else:
                self.log_test("R2 Cover Image Accessibility", False, f"Cover not accessible: {cover_response.status_code}")
        except Exception as e:
            self.log_test("R2 Cover Image Accessibility", False, f"Cover access error: {str(e)}")

    def test_book_retrieval_with_r2(self):
        """Test book retrieval returns correct R2 URLs"""
        print(f"\n🔍 Testing Book Retrieval with R2 URLs...")
        
        try:
            response = requests.get(f"{self.base_url}/api/books/{self.test_book_id}")
            
            if response.status_code == 200:
                book_data = response.json()
                pdf_url = book_data.get('pdf_file', '')
                cover_url = book_data.get('cover_image', '')
                
                if pdf_url.startswith(self.r2_public_url) and cover_url.startswith(self.r2_public_url):
                    self.log_test("Book Retrieval with R2 URLs", True)
                else:
                    self.log_test("Book Retrieval with R2 URLs", False, f"Retrieved URLs don't match R2 domain")
            else:
                self.log_test("Book Retrieval with R2 URLs", False, f"Retrieval failed: {response.status_code}")
                
        except Exception as e:
            self.log_test("Book Retrieval with R2 URLs", False, f"Exception: {str(e)}")

    def test_book_listing_with_r2(self):
        """Test book listing includes R2 URLs"""
        print(f"\n🔍 Testing Book Listing with R2 URLs...")
        
        try:
            response = requests.get(f"{self.base_url}/api/books")
            
            if response.status_code == 200:
                books = response.json()
                r2_books_found = 0
                
                for book in books:
                    pdf_url = book.get('pdf_file', '')
                    cover_url = book.get('cover_image', '')
                    
                    if pdf_url.startswith(self.r2_public_url) and cover_url.startswith(self.r2_public_url):
                        r2_books_found += 1
                
                if r2_books_found > 0:
                    self.log_test("Book Listing with R2 URLs", True, f"Found {r2_books_found} books using R2 URLs")
                else:
                    self.log_test("Book Listing with R2 URLs", False, "No books found using R2 URLs")
            else:
                self.log_test("Book Listing with R2 URLs", False, f"Listing failed: {response.status_code}")
                
        except Exception as e:
            self.log_test("Book Listing with R2 URLs", False, f"Exception: {str(e)}")

    def test_my_books_with_r2(self):
        """Test my books endpoint includes R2 URLs"""
        print(f"\n🔍 Testing My Books with R2 URLs...")
        
        try:
            headers = {'Authorization': f'Bearer {self.token}'}
            response = requests.get(f"{self.base_url}/api/books/user/my-books", headers=headers)
            
            if response.status_code == 200:
                books = response.json()
                r2_books_found = 0
                
                for book in books:
                    pdf_url = book.get('pdf_file', '')
                    cover_url = book.get('cover_image', '')
                    
                    if pdf_url.startswith(self.r2_public_url) and cover_url.startswith(self.r2_public_url):
                        r2_books_found += 1
                
                if r2_books_found > 0:
                    self.log_test("My Books with R2 URLs", True, f"Found {r2_books_found} user books using R2 URLs")
                else:
                    self.log_test("My Books with R2 URLs", False, "No user books found using R2 URLs")
            else:
                self.log_test("My Books with R2 URLs", False, f"My books failed: {response.status_code}")
                
        except Exception as e:
            self.log_test("My Books with R2 URLs", False, f"Exception: {str(e)}")

    def test_favorites_with_r2(self):
        """Test favorites functionality with R2 books"""
        print(f"\n🔍 Testing Favorites with R2 Books...")
        
        if not hasattr(self, 'test_book_id'):
            self.log_test("Favorites with R2 Books", False, "No test book available")
            return
        
        try:
            headers = {'Authorization': f'Bearer {self.token}'}
            
            # Add to favorites
            response = requests.post(f"{self.base_url}/api/books/{self.test_book_id}/favorite", headers=headers)
            
            if response.status_code == 200:
                # Get favorites list
                fav_response = requests.get(f"{self.base_url}/api/favorites", headers=headers)
                
                if fav_response.status_code == 200:
                    favorites = fav_response.json()
                    r2_favorites_found = 0
                    
                    for book in favorites:
                        pdf_url = book.get('pdf_file', '')
                        cover_url = book.get('cover_image', '')
                        
                        if pdf_url.startswith(self.r2_public_url) and cover_url.startswith(self.r2_public_url):
                            r2_favorites_found += 1
                    
                    if r2_favorites_found > 0:
                        self.log_test("Favorites with R2 Books", True, f"Found {r2_favorites_found} favorite books using R2 URLs")
                    else:
                        self.log_test("Favorites with R2 Books", False, "No favorite books using R2 URLs")
                else:
                    self.log_test("Favorites with R2 Books", False, f"Get favorites failed: {fav_response.status_code}")
            else:
                self.log_test("Favorites with R2 Books", False, f"Add to favorites failed: {response.status_code}")
                
        except Exception as e:
            self.log_test("Favorites with R2 Books", False, f"Exception: {str(e)}")

    def cleanup(self):
        """Clean up test data"""
        if hasattr(self, 'test_book_id') and self.token:
            try:
                headers = {'Authorization': f'Bearer {self.token}'}
                requests.delete(f"{self.base_url}/api/books/{self.test_book_id}", headers=headers)
                print(f"🧹 Cleaned up test book: {self.test_book_id}")
            except:
                pass

    def run_all_tests(self):
        """Run all comprehensive R2 integration tests"""
        print("🚀 Starting Comprehensive R2 Integration Tests...")
        print("=" * 60)
        
        if not self.setup_user():
            return False
        
        # Core R2 integration tests
        self.test_r2_book_upload_integration()
        self.test_book_listing_with_r2()
        self.test_my_books_with_r2()
        self.test_favorites_with_r2()
        
        self.cleanup()
        return True

    def print_summary(self):
        """Print comprehensive test summary"""
        print("\n" + "=" * 60)
        print("📊 COMPREHENSIVE R2 INTEGRATION TEST SUMMARY")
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
        
        print("\n✅ PASSED TESTS:")
        for result in self.test_results:
            if result['success']:
                print(f"   - {result['test']}")
        
        return self.tests_passed == self.tests_run

def main():
    tester = ComprehensiveR2Tester()
    
    try:
        tester.run_all_tests()
        success = tester.print_summary()
        return 0 if success else 1
    except Exception as e:
        print(f"❌ Comprehensive R2 test execution failed: {str(e)}")
        return 1

if __name__ == "__main__":
    sys.exit(main())