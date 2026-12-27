backend/
 └── app/
      ├── core/
      ├── models/
      ├── repositories/
      ├── routers/
      ├── schemas/
      ├── services/
      ├── utils/
      ├── main.py

1. main.py : 
  its an application entry point.
  here we inlized boject of fastapi
  and call all the routers.

  Flow :
  Request
   ↓
  main.py
   ↓
  router
   ↓
  service
   ↓
  repository
   ↓
  Database
     ↓
  Response
   ←
  main.py
   ←
  router


2. Routers :
  All the endpoints are defiend here.
  Router can only receive request
  Trigger validation
  Call service
  and return response.

3. Schemas : 
  Schemas are used for user requst and response data validation
  in fastapi we used pydantic model
  They ensure type safety and data intigrity

4. Service :
  all The business logic is implement in service
  it act as bridge between the router and repository layer

5. Repositories :
  all The database realated queries, operation is performed in Repositories.
  CURD 

6. Models 
  Models is used to define database tables.
  using sqlAlchemy ORM each model maps directly to a database table.

  - orm that can converts python object into database records

7. Core : 
  it contains the app's core configurations
  like database connection
  settings
  application instance
  dependencies

8. Utils : 
    reusable helper function
    it is widely used in whole prjects.


4.Architecture flow of bookflow Project

                React Frontend
                       |
                 Axios API Calls
                       |
                 FastAPI Backend
                       |
                    Routers
                       |
                    Services
                       |
                 Repositories
                       |
                    Models
                       |
                   Database

Front End: 
1. Entry point 
  main.jsx 
  it initalize the react and call App.jsx

  app.jsx handles application routing.

  pages : Actual pages.
  components : Reusable UI components
  layouts : Layout structures
  services : API request logic
  context : Global state management
  hooks : Custom React hooks
  utils : Utility functions
  api : backend communication
  
  react =--> axios ---> backend communication



Customer:
- Home Page
- Book appointments
- View queue

Business Owner:
- Dashboard
- Customers
- Services
- Staff
- Settings

Staff:
- Dashboard
- Queue
- Appointments