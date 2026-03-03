import sys
import os

# Add current directory to path
sys.path.append(os.getcwd())

print("Testing imports...")
try:
    print("Importing database...")
    import database
    print("Importing models...")
    import models
    print("Importing food_engine...")
    import food_engine
    print("Importing routers.food_router...")
    from routers import food_router
    print("Importing main...")
    import main
    print("ALL IMPORTS SUCCESSFUL!")
except Exception as e:
    import traceback
    traceback.print_exc()
    sys.exit(1)
